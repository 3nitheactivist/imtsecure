const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const { shiftCreateSchema, shiftUpdateSchema, SHIFT_STATUSES } = require("../lib/validators");

const STAFF_SUMMARY_SELECT = {
  id: true,
  fullName: true,
  staffId: true,
  department: true,
  position: true,
};

const SHIFT_TYPE_LABELS = { MORNING: "Morning", AFTERNOON: "Afternoon", NIGHT: "Night" };

function getWeekRange(dateInput) {
  const d = new Date(dateInput);
  const day = d.getUTCDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const weekStart = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + diffToMonday)
  );
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  weekEnd.setUTCHours(23, 59, 59, 999);
  return { weekStart, weekEnd };
}

function findConflict({ staffId, shiftDate, shiftType, excludeId }) {
  return prisma.shift.findFirst({
    where: {
      staffId,
      shiftDate,
      shiftType,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    include: { staff: { select: STAFF_SUMMARY_SELECT } },
  });
}

async function list(req, res, next) {
  try {
    const { weekOf, staffId, location, status, dateFrom, dateTo } = req.query;

    if (weekOf) {
      const { weekStart, weekEnd } = getWeekRange(weekOf);
      const shifts = await prisma.shift.findMany({
        where: { shiftDate: { gte: weekStart, lte: weekEnd } },
        orderBy: { shiftDate: "asc" },
        include: { staff: { select: STAFF_SUMMARY_SELECT } },
      });
      return ok(res, { shifts, weekStart, weekEnd });
    }

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);

    const shiftDate = {};
    if (dateFrom) shiftDate.gte = new Date(dateFrom);
    if (dateTo) shiftDate.lte = new Date(dateTo);

    const where = {
      ...(staffId ? { staffId } : {}),
      ...(location ? { location: { contains: location, mode: "insensitive" } } : {}),
      ...(status && SHIFT_STATUSES.includes(status) ? { status } : {}),
      ...(Object.keys(shiftDate).length ? { shiftDate } : {}),
    };

    const [shifts, total] = await Promise.all([
      prisma.shift.findMany({
        where,
        orderBy: { shiftDate: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { staff: { select: STAFF_SUMMARY_SELECT } },
      }),
      prisma.shift.count({ where }),
    ]);

    return ok(res, {
      shifts,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const shift = await prisma.shift.findUnique({
      where: { id: req.params.id },
      include: { staff: { select: STAFF_SUMMARY_SELECT } },
    });
    if (!shift) {
      return fail(res, 404, "Shift not found");
    }
    return ok(res, { shift });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const parsed = shiftCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid shift data", parsed.error.flatten().fieldErrors);
    }
    const { staffId, shiftDate, shiftType } = parsed.data;

    const staff = await prisma.staff.findUnique({ where: { id: staffId } });
    if (!staff) {
      return fail(res, 400, "Staff member not found");
    }

    const conflict = await findConflict({ staffId, shiftDate, shiftType });
    if (conflict) {
      return fail(
        res,
        409,
        `${staff.fullName} is already scheduled for the ${SHIFT_TYPE_LABELS[shiftType]} shift on this date`
      );
    }

    const shift = await prisma.shift.create({
      data: parsed.data,
      include: { staff: { select: STAFF_SUMMARY_SELECT } },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "SHIFT_CREATED",
      entityType: "Shift",
      entityId: shift.id,
      details: { staffName: staff.fullName, shiftDate: shift.shiftDate, shiftType: shift.shiftType },
    });

    return ok(res, { shift }, 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const parsed = shiftUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid shift data", parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.shift.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Shift not found");
    }

    let reassignedStaff = null;
    if (parsed.data.staffId) {
      reassignedStaff = await prisma.staff.findUnique({ where: { id: parsed.data.staffId } });
      if (!reassignedStaff) {
        return fail(res, 400, "Staff member not found");
      }
    }

    const staffId = parsed.data.staffId ?? existing.staffId;
    const shiftDate = parsed.data.shiftDate ?? existing.shiftDate;
    const shiftType = parsed.data.shiftType ?? existing.shiftType;

    const conflict = await findConflict({ staffId, shiftDate, shiftType, excludeId: existing.id });
    if (conflict) {
      return fail(
        res,
        409,
        `${conflict.staff.fullName} is already scheduled for the ${SHIFT_TYPE_LABELS[shiftType]} shift on this date`
      );
    }

    const shift = await prisma.shift.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { staff: { select: STAFF_SUMMARY_SELECT } },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "SHIFT_UPDATED",
      entityType: "Shift",
      entityId: shift.id,
      details: { changes: parsed.data },
    });

    return ok(res, { shift });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await prisma.shift.findUnique({
      where: { id: req.params.id },
      include: { staff: { select: STAFF_SUMMARY_SELECT } },
    });
    if (!existing) {
      return fail(res, 404, "Shift not found");
    }

    await prisma.shift.delete({ where: { id: req.params.id } });

    await writeAuditLog({
      userId: req.user.sub,
      action: "SHIFT_DELETED",
      entityType: "Shift",
      entityId: existing.id,
      details: {
        staffName: existing.staff.fullName,
        shiftDate: existing.shiftDate,
        shiftType: existing.shiftType,
      },
    });

    return ok(res, { message: "Shift deleted" });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, remove, getWeekRange };
