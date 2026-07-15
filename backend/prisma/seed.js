require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../src/lib/prisma");

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL || "admin@imtsecure.test").toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
  const fullName = process.env.SEED_ADMIN_NAME || "System Administrator";

  const passwordHash = await bcrypt.hash(password, 12);

  const admin = await prisma.user.upsert({
    where: { email },
    update: {},
    create: {
      fullName,
      email,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: admin.id,
      action: "SEED_ADMIN_CREATED",
      entityType: "User",
      entityId: admin.id,
      details: { email },
    },
  });

  console.log(`Seeded admin user: ${email}`);

  const mgmtEmail = (process.env.SEED_MANAGEMENT_EMAIL || "management@imtsecure.test").toLowerCase();
  const mgmtPassword = process.env.SEED_MANAGEMENT_PASSWORD || "ChangeMe123!";
  const mgmtFullName = process.env.SEED_MANAGEMENT_NAME || "Management Viewer";

  const mgmtPasswordHash = await bcrypt.hash(mgmtPassword, 12);

  const management = await prisma.user.upsert({
    where: { email: mgmtEmail },
    update: {},
    create: {
      fullName: mgmtFullName,
      email: mgmtEmail,
      passwordHash: mgmtPasswordHash,
      role: "MANAGEMENT",
      isActive: true,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: management.id,
      action: "SEED_MANAGEMENT_CREATED",
      entityType: "User",
      entityId: management.id,
      details: { email: mgmtEmail },
    },
  });

  console.log(`Seeded management user: ${mgmtEmail}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
