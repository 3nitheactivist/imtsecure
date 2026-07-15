const jwt = require("jsonwebtoken");
const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const { registerSchema, loginSchema } = require("../lib/validators");
const { setAuthCookie, clearAuthCookie } = require("../lib/cookies");
const { hashPassword, comparePassword } = require("../lib/passwords");
const { toPublicUser } = require("../lib/serializers");

function signToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email, role: user.role, fullName: user.fullName },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "8h" }
  );
}

async function register(req, res, next) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid registration data", parsed.error.flatten().fieldErrors);
    }
    const { fullName, email, password, role } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return fail(res, 409, "A user with this email already exists");
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { fullName, email, passwordHash, role: role || undefined },
    });

    await writeAuditLog({
      userId: user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role },
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    return ok(res, { user: toPublicUser(user) }, 201);
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid login data", parsed.error.flatten().fieldErrors);
    }
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.isActive) {
      return fail(res, 401, "Invalid email or password");
    }

    const passwordMatches = await comparePassword(password, user.passwordHash);
    if (!passwordMatches) {
      return fail(res, 401, "Invalid email or password");
    }

    await writeAuditLog({
      userId: user.id,
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
      details: { email: user.email },
    });

    const token = signToken(user);
    setAuthCookie(res, token);
    return ok(res, { user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

async function logout(req, res) {
  clearAuthCookie(res);
  return ok(res, { message: "Logged out" });
}

async function me(req, res, next) {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.sub } });
    if (!user || !user.isActive) {
      return fail(res, 404, "User not found");
    }
    return ok(res, { user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, me };
