const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const { hashPassword } = require("../lib/passwords");
const { toPublicUser } = require("../lib/serializers");
const { userCreateSchema, userUpdateSchema, ROLES } = require("../lib/validators");

const STAFF_LINK_SELECT = { id: true, fullName: true, staffId: true };

async function list(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);
    const { search, role, isActive } = req.query;

    const where = {
      ...(role && ROLES.includes(role) ? { role } : {}),
      ...(isActive === "true" ? { isActive: true } : {}),
      ...(isActive === "false" ? { isActive: false } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { email: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { fullName: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { staff: { select: STAFF_LINK_SELECT } },
      }),
      prisma.user.count({ where }),
    ]);

    return ok(res, {
      users: users.map(toPublicUser),
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      include: { staff: { select: STAFF_LINK_SELECT } },
    });
    if (!user) {
      return fail(res, 404, "User not found");
    }
    return ok(res, { user: toPublicUser(user) });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const parsed = userCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid user data", parsed.error.flatten().fieldErrors);
    }
    const { fullName, email, password, role, staffId } = parsed.data;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return fail(res, 409, "A user with this email already exists");
    }

    if (staffId) {
      const targetStaff = await prisma.staff.findUnique({ where: { id: staffId } });
      if (!targetStaff) {
        return fail(res, 400, "Staff record not found");
      }
      if (targetStaff.userId) {
        return fail(res, 400, "This staff record is already linked to another user account");
      }
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({ data: { fullName, email, passwordHash, role } });

    if (staffId) {
      await prisma.staff.update({ where: { id: staffId }, data: { userId: user.id } });
    }

    await writeAuditLog({
      userId: req.user.sub,
      action: "USER_CREATED",
      entityType: "User",
      entityId: user.id,
      details: { email: user.email, role: user.role, staffId: staffId || undefined },
    });

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { staff: { select: STAFF_LINK_SELECT } },
    });
    return ok(res, { user: toPublicUser(fullUser) }, 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const parsed = userUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid user data", parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "User not found");
    }

    if (parsed.data.isActive === false && req.user.sub === existing.id) {
      return fail(res, 400, "You cannot deactivate your own account");
    }

    const hasStaffIdChange = Object.prototype.hasOwnProperty.call(parsed.data, "staffId");
    const { staffId, ...updateData } = parsed.data;
    let currentStaffLink = null;

    if (hasStaffIdChange) {
      currentStaffLink = await prisma.staff.findFirst({ where: { userId: existing.id } });

      if (staffId !== null && !(currentStaffLink && currentStaffLink.id === staffId)) {
        const targetStaff = await prisma.staff.findUnique({ where: { id: staffId } });
        if (!targetStaff) {
          return fail(res, 400, "Staff record not found");
        }
        if (targetStaff.userId && targetStaff.userId !== existing.id) {
          return fail(res, 400, "This staff record is already linked to another user account");
        }
      }
    }

    const user = await prisma.user.update({ where: { id: existing.id }, data: updateData });

    if (hasStaffIdChange) {
      if (currentStaffLink && currentStaffLink.id !== staffId) {
        await prisma.staff.update({ where: { id: currentStaffLink.id }, data: { userId: null } });
      }
      if (staffId && (!currentStaffLink || currentStaffLink.id !== staffId)) {
        await prisma.staff.update({ where: { id: staffId }, data: { userId: user.id } });
      }
    }

    await writeAuditLog({
      userId: req.user.sub,
      action: "USER_UPDATED",
      entityType: "User",
      entityId: user.id,
      details: { changes: parsed.data },
    });

    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
      include: { staff: { select: STAFF_LINK_SELECT } },
    });
    return ok(res, { user: toPublicUser(fullUser) });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update };
