const prisma = require("./prisma");

async function writeAuditLog({ userId, action, entityType, entityId, details }) {
  await prisma.auditLog.create({
    data: {
      userId: userId ?? null,
      action,
      entityType,
      entityId: entityId ?? null,
      details: details ?? undefined,
    },
  });
}

module.exports = { writeAuditLog };
