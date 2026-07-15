const jwt = require("jsonwebtoken");
const { fail } = require("../lib/response");
const { COOKIE_NAME } = require("../lib/cookies");

function authenticateToken(req, res, next) {
  const header = req.headers["authorization"];
  const bearerToken = header && header.startsWith("Bearer ") ? header.slice(7) : null;
  const token = bearerToken || req.cookies?.[COOKIE_NAME];

  if (!token) {
    return fail(res, 401, "Authentication token required");
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return fail(res, 401, "Invalid or expired token");
  }
}

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return fail(res, 401, "Authentication required");
    }
    if (!allowedRoles.includes(req.user.role)) {
      return fail(res, 403, "You do not have permission to perform this action");
    }
    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
