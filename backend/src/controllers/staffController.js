const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const { staffCreateSchema, staffUpdateSchema, DEPARTMENTS, STAFF_STATUSES } = require("../lib/validators");

const LINKED_USER_SELECT = { id: true, fullName: true, email: true, role: true, isActive: true };

async function list(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);
    const { search, department, status } = req.query;

    const where = {
      ...(department && DEPARTMENTS.includes(department) ? { department } : {}),
      ...(status && STAFF_STATUSES.includes(status) ? { status } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { staffId: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [staff, total] = await Promise.all([
      prisma.staff.findMany({
        where,
        orderBy: { fullName: "asc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: LINKED_USER_SELECT } },
      }),
      prisma.staff.count({ where }),
    ]);

    return ok(res, {
      staff,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const staff = await prisma.staff.findUnique({
      where: { id: req.params.id },
      include: { user: { select: LINKED_USER_SELECT } },
    });
    if (!staff) {
      return fail(res, 404, "Staff record not found");
    }
    return ok(res, { staff });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const parsed = staffCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid staff data", parsed.error.flatten().fieldErrors);
    }

    const staff = await prisma.staff.create({ data: parsed.data });

    await writeAuditLog({
      userId: req.user.sub,
      action: "STAFF_CREATED",
      entityType: "Staff",
      entityId: staff.id,
      details: { staffId: staff.staffId, fullName: staff.fullName },
    });

    return ok(res, { staff }, 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const parsed = staffUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid staff data", parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.staff.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Staff record not found");
    }

    const staff = await prisma.staff.update({
      where: { id: req.params.id },
      data: parsed.data,
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "STAFF_UPDATED",
      entityType: "Staff",
      entityId: staff.id,
      details: { changes: parsed.data },
    });

    return ok(res, { staff });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await prisma.staff.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Staff record not found");
    }

    const staff = await prisma.staff.update({
      where: { id: req.params.id },
      data: { status: "TERMINATED" },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "STAFF_TERMINATED",
      entityType: "Staff",
      entityId: staff.id,
      details: { staffId: staff.staffId, fullName: staff.fullName },
    });

    return ok(res, { staff });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove };
