const prisma = require("../lib/prisma");
const { ok } = require("../lib/response");
const { INCIDENT_CATEGORIES, INCIDENT_SEVERITIES } = require("../lib/validators");
const { getWeekRange } = require("./shiftController");

const STAFF_SUMMARY_SELECT = {
  id: true,
  fullName: true,
  staffId: true,
  department: true,
  position: true,
};

const AUDIT_TRAIL_LIMIT = 500;

async function incidentsSummary(req, res, next) {
  try {
    const { from, to, category, severity } = req.query;

    const dateOccurred = {};
    if (from) dateOccurred.gte = new Date(from);
    if (to) dateOccurred.lte = new Date(to);

    const where = {
      ...(Object.keys(dateOccurred).length ? { dateOccurred } : {}),
      ...(category && INCIDENT_CATEGORIES.includes(category) ? { category } : {}),
      ...(severity && INCIDENT_SEVERITIES.includes(severity) ? { severity } : {}),
    };

    const [incidents, byCategory, bySeverity, byStatus, total] = await Promise.all([
      prisma.incident.findMany({
        where,
        orderBy: { dateOccurred: "asc" },
        include: {
          reportedBy: { select: STAFF_SUMMARY_SELECT },
          assignedTo: { select: STAFF_SUMMARY_SELECT },
        },
      }),
      prisma.incident.groupBy({ by: ["category"], where, _count: true }),
      prisma.incident.groupBy({ by: ["severity"], where, _count: true }),
      prisma.incident.groupBy({ by: ["status"], where, _count: true }),
      prisma.incident.count({ where }),
    ]);

    return ok(res, {
      range: { from: from || null, to: to || null },
      filters: { category: category || null, severity: severity || null },
      total,
      byCategory: byCategory.map((g) => ({ category: g.category, count: g._count })),
      bySeverity: bySeverity.map((g) => ({ severity: g.severity, count: g._count })),
      byStatus: byStatus.map((g) => ({ status: g.status, count: g._count })),
      incidents,
    });
  } catch (err) {
    next(err);
  }
}

async function staffSummary(req, res, next) {
  try {
    const [total, byDepartment, byStatus] = await Promise.all([
      prisma.staff.count(),
      prisma.staff.groupBy({ by: ["department"], _count: true }),
      prisma.staff.groupBy({ by: ["status"], _count: true }),
    ]);

    return ok(res, {
      total,
      byDepartment: byDepartment.map((g) => ({ department: g.department, count: g._count })),
      byStatus: byStatus.map((g) => ({ status: g.status, count: g._count })),
    });
  } catch (err) {
    next(err);
  }
}

async function shiftsSummary(req, res, next) {
  try {
    const { weekStart, weekEnd } = getWeekRange(req.query.weekOf || new Date());
    const where = { shiftDate: { gte: weekStart, lte: weekEnd } };

    const [total, byStatus] = await Promise.all([
      prisma.shift.count({ where }),
      prisma.shift.groupBy({ by: ["status"], where, _count: true }),
    ]);

    return ok(res, {
      weekStart,
      weekEnd,
      total,
      byStatus: byStatus.map((g) => ({ status: g.status, count: g._count })),
    });
  } catch (err) {
    next(err);
  }
}

async function assetsSummary(req, res, next) {
  try {
    const [total, byCategory, byStatus, valueAgg] = await Promise.all([
      prisma.asset.count(),
      prisma.asset.groupBy({ by: ["category"], _count: true }),
      prisma.asset.groupBy({ by: ["status"], _count: true }),
      prisma.asset.aggregate({ _sum: { value: true } }),
    ]);

    return ok(res, {
      total,
      byCategory: byCategory.map((g) => ({ category: g.category, count: g._count })),
      byStatus: byStatus.map((g) => ({ status: g.status, count: g._count })),
      totalValue: Number(valueAgg._sum.value || 0),
    });
  } catch (err) {
    next(err);
  }
}

async function auditTrail(req, res, next) {
  try {
    const { from, to, userId } = req.query;

    const timestamp = {};
    if (from) timestamp.gte = new Date(from);
    if (to) timestamp.lte = new Date(to);

    const where = {
      ...(Object.keys(timestamp).length ? { timestamp } : {}),
      ...(userId ? { userId } : {}),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { timestamp: "desc" },
        take: AUDIT_TRAIL_LIMIT,
        include: { user: { select: { id: true, fullName: true, email: true, role: true } } },
      }),
      prisma.auditLog.count({ where }),
    ]);

    return ok(res, {
      range: { from: from || null, to: to || null },
      filters: { userId: userId || null },
      total,
      count: logs.length,
      truncated: total > logs.length,
      logs,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { incidentsSummary, staffSummary, shiftsSummary, assetsSummary, auditTrail };
