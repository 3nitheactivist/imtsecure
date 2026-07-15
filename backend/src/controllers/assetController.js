const prisma = require("../lib/prisma");
const { ok, fail } = require("../lib/response");
const { writeAuditLog } = require("../lib/audit");
const {
  assetCreateSchema,
  assetUpdateSchema,
  assetLogEntrySchema,
  ASSET_CATEGORIES,
  ASSET_STATUSES,
} = require("../lib/validators");

const STAFF_SUMMARY_SELECT = {
  id: true,
  fullName: true,
  staffId: true,
  department: true,
  position: true,
};

async function generateAssetTag(tx) {
  const count = await tx.asset.count();
  return `AST-${String(count + 1).padStart(4, "0")}`;
}

async function list(req, res, next) {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.pageSize, 10) || 20, 1), 100);
    const { search, category, status, assignedToId } = req.query;

    const where = {
      ...(category && ASSET_CATEGORIES.includes(category) ? { category } : {}),
      ...(status && ASSET_STATUSES.includes(status) ? { status } : {}),
      ...(assignedToId ? { assignedToId } : {}),
      ...(search
        ? {
            OR: [
              { assetTag: { contains: search, mode: "insensitive" } },
              { name: { contains: search, mode: "insensitive" } },
              { serialNumber: { contains: search, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    const [assets, total] = await Promise.all([
      prisma.asset.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { assignedTo: { select: STAFF_SUMMARY_SELECT } },
      }),
      prisma.asset.count({ where }),
    ]);

    return ok(res, {
      assets,
      pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) || 1 },
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const asset = await prisma.asset.findUnique({
      where: { id: req.params.id },
      include: {
        assignedTo: { select: STAFF_SUMMARY_SELECT },
        logs: {
          orderBy: { createdAt: "desc" },
          include: { author: { select: STAFF_SUMMARY_SELECT } },
        },
      },
    });
    if (!asset) {
      return fail(res, 404, "Asset not found");
    }
    return ok(res, { asset });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const parsed = assetCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid asset data", parsed.error.flatten().fieldErrors);
    }
    const { assignedToId } = parsed.data;

    if (assignedToId) {
      const assignedTo = await prisma.staff.findUnique({ where: { id: assignedToId } });
      if (!assignedTo) {
        return fail(res, 400, "Assigned staff member not found");
      }
    }

    const asset = await prisma.$transaction(async (tx) => {
      const assetTag = await generateAssetTag(tx);
      return tx.asset.create({
        data: { ...parsed.data, assetTag },
        include: { assignedTo: { select: STAFF_SUMMARY_SELECT } },
      });
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "ASSET_CREATED",
      entityType: "Asset",
      entityId: asset.id,
      details: { assetTag: asset.assetTag, name: asset.name },
    });

    return ok(res, { asset }, 201);
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const parsed = assetUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid asset data", parsed.error.flatten().fieldErrors);
    }

    const existing = await prisma.asset.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Asset not found");
    }

    if (parsed.data.assignedToId) {
      const assignedTo = await prisma.staff.findUnique({ where: { id: parsed.data.assignedToId } });
      if (!assignedTo) {
        return fail(res, 400, "Assigned staff member not found");
      }
    }

    const asset = await prisma.asset.update({
      where: { id: req.params.id },
      data: parsed.data,
      include: { assignedTo: { select: STAFF_SUMMARY_SELECT } },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "ASSET_UPDATED",
      entityType: "Asset",
      entityId: asset.id,
      details: { assetTag: asset.assetTag, changes: parsed.data },
    });

    return ok(res, { asset });
  } catch (err) {
    next(err);
  }
}

async function addLog(req, res, next) {
  try {
    const parsed = assetLogEntrySchema.safeParse(req.body);
    if (!parsed.success) {
      return fail(res, 400, "Invalid log data", parsed.error.flatten().fieldErrors);
    }
    const { authorId, note, statusChangeTo } = parsed.data;

    const existing = await prisma.asset.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Asset not found");
    }

    const author = await prisma.staff.findUnique({ where: { id: authorId } });
    if (!author) {
      return fail(res, 400, "Author staff member not found");
    }

    const log = await prisma.$transaction(async (tx) => {
      const created = await tx.assetLog.create({
        data: { assetId: req.params.id, authorId, note, statusChangeTo: statusChangeTo || null },
        include: { author: { select: STAFF_SUMMARY_SELECT } },
      });
      if (statusChangeTo) {
        await tx.asset.update({
          where: { id: req.params.id },
          data: { status: statusChangeTo },
        });
      }
      return created;
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: statusChangeTo ? "ASSET_STATUS_CHANGED" : "ASSET_NOTE_ADDED",
      entityType: "Asset",
      entityId: req.params.id,
      details: { assetTag: existing.assetTag, note, statusChangeTo: statusChangeTo || undefined },
    });

    return ok(res, { log }, 201);
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const existing = await prisma.asset.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return fail(res, 404, "Asset not found");
    }

    const asset = await prisma.asset.update({
      where: { id: req.params.id },
      data: { status: "DECOMMISSIONED" },
    });

    await writeAuditLog({
      userId: req.user.sub,
      action: "ASSET_DECOMMISSIONED",
      entityType: "Asset",
      entityId: asset.id,
      details: { assetTag: asset.assetTag, name: asset.name },
    });

    return ok(res, { asset });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update, addLog, remove };
