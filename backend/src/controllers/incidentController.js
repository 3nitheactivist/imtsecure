const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const {
  incidentCreateSchema,
  incidentUpdateSchema,
  incidentTimelineEntrySchema,
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} = require("../lib/validators");

const STAFF_SUMMARY_SELECT = {
  id: true,
  fullName: true,
  staffId: true,
  department: true,
  position: true,
};

async function generateIncidentNumber(tx) {
  const year = new Date().getFullYear();
  const prefix = `INC-${year}-`;
  const count = await tx.incident.count({
    where: { incidentNumber: { startsWith: prefix } },
  });
  return `${prefix}${String(count + 1).padStart(4, "0")}`;
}

async function list(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);
    const { search, status, category, severity, dateFrom, dateTo } = req.query;

    const dateOccurred = {};
    if (dateFrom) dateOccurred.gte = new Date(dateFrom);
    if (dateTo) dateOccurred.lte = new Date(dateTo);

    const where = {
      ...(status && INCIDENT_STATUSES.includes(status) ? { status } : {}),
      ...(category && INCIDENT_CATEGORIES.includes(category) ? { category } : {}),
      ...(severity && INCIDENT_SEVERITIES.includes(severity) ? { severity } : {}),
      ...(Object.keys(dateOccurred).length ? { dateOccurred } : {}),
      ...(search
        ? {
            OR: [
              { incidentNumber: { contains: search, mode: "insensitive" } },
              { title: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [incidents, total] = await Promise.all([
      prisma.incident.findMany({
        where,
        orderBy: { dateReported: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          reportedBy: { select: STAFF_SUMMARY_SELECT },
          assignedTo: { select: STAFF_SUMMARY_SELECT },
        },
      }),
      prisma.incident.count({ where }),
    ]);

    return ok(res, {
      incidents,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const incident = await prisma.incident.findUnique({
      where: { id: req.params.id },
      include: {
        reportedBy: { select: STAFF_SUMMARY_SELECT },
        assignedTo: { select: STAFF_SUMMARY_SELECT },
        updates: {
          orderBy: { createdAt: "desc" },
          include: { author: { select: STAFF_SUMMARY_SELECT } },
        },
      },
    });
    if (!incident) {
      return fail(res, 404, "Incident not found");
    }
    return ok(res, { incident });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const parsed = incidentCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid incident data", parsed.error.flatten().fieldErrors);
    }
    const { reportedById, assignedToId } = parsed.data;

    const reportedBy = await prisma.staff.findUnique({ where: { id: reportedById } });
    if (!reportedBy) {
      return fail(res, 400, "Reporting staff member not found");
    }
    if (assignedToId) {
      const assignedTo = await prisma.staff.findUnique({ where: { id: assignedToId } });
      if (!assignedTo) {
        return fail(res, 400, "Assigned staff member not found");
      }
    }

    const incident = await prisma.$transaction(async (tx) => {
      const incidentNumber = await generateIncidentNumber(tx);
      return tx.incident.create({
        data: { ...parsed.data, incidentNumber },
        include: {
          reportedBy: { select: STAFF_SUMMARY_SELECT },
          assignedTo: { select: STAFF_SUMMARY_SELECT },
        },
      });
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "INCIDENT_CREATED",
      entityType: "Incident",
      entityId: incident.id,
      details: { incidentNumber: incident.incidentNumber, title: incident.title },
    });

    return ok(res, { incident }, 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const parsed = incidentUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid incident data", parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.incident.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Incident not found");
    }

    if (parsed.data.assignedToId) {
      const assignedTo = await prisma.staff.findUnique({ where: { id: parsed.data.assignedToId } });
      if (!assignedTo) {
        return fail(res, 400, "Assigned staff member not found");
      }
    }

    const incident = await prisma.incident.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: {
        reportedBy: { select: STAFF_SUMMARY_SELECT },
        assignedTo: { select: STAFF_SUMMARY_SELECT },
      },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "INCIDENT_UPDATED",
      entityType: "Incident",
      entityId: incident.id,
      details: { incidentNumber: incident.incidentNumber, changes: parsed.data },
    });

    return ok(res, { incident });
  } catch (err) {
    next(err);
  }
}

async function addUpdate(req, res, next) {
  try {
    const parsed = incidentTimelineEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid update data", parsed.error.flatten().fieldErrors);
    }
    const { authorId, note, statusChangeTo } = parsed.data;

    const existing = await prisma.incident.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Incident not found");
    }

    const author = await prisma.staff.findUnique({ where: { id: authorId } });
    if (!author) {
      return fail(res, 400, "Author staff member not found");
    }

    const update = await prisma.$transaction(async (tx) => {
      const created = await tx.incidentUpdate.create({
        data: { incidentId: req.params.id, authorId, note, statusChangeTo: statusChangeTo || null },
        include: { author: { select: STAFF_SUMMARY_SELECT } },
      });
      if (statusChangeTo) {
        await tx.incident.update({
          where: { id: req.params.id },
          data: { status: statusChangeTo },
        });
      }
      return created;
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: statusChangeTo ? "INCIDENT_STATUS_CHANGED" : "INCIDENT_NOTE_ADDED",
      entityType: "Incident",
      entityId: req.params.id,
      details: { incidentNumber: existing.incidentNumber, note, statusChangeTo: statusChangeTo || undefined },
    });

    return ok(res, { update }, 201);
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, addUpdate };
