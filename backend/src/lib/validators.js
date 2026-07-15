const { z } = require("zod");

const ROLES = [
  "ADMIN",
  "SECURITY_OPERATIONS",
  "INTELLIGENCE_TRAINING",
  "ADMINISTRATION",
  "MANAGEMENT",
];

const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(ROLES).optional(),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const DEPARTMENTS = ["SECURITY_OPERATIONS", "INTELLIGENCE_TRAINING", "ADMINISTRATION"];
const STAFF_STATUSES = ["ACTIVE", "ON_LEAVE", "SUSPENDED", "TERMINATED"];

const staffCreateSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters"),
  staffId: z.string().trim().min(1, "Staff ID is required"),
  department: z.enum(DEPARTMENTS),
  position: z.string().trim().min(1, "Position is required"),
  phoneNumber: z.string().trim().min(1, "Phone number is required"),
  email: z.string().trim().toLowerCase().email("Invalid email address"),
  dateEmployed: z.coerce.date(),
  status: z.enum(STAFF_STATUSES).optional(),
});

const staffUpdateSchema = staffCreateSchema.partial();

const INCIDENT_CATEGORIES = [
  "THEFT",
  "VANDALISM",
  "ASSAULT",
  "TRESPASSING",
  "FIRE_SAFETY",
  "MEDICAL_EMERGENCY",
  "TRAFFIC_VIOLATION",
  "SUSPICIOUS_ACTIVITY",
  "OTHER",
];
const INCIDENT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
const INCIDENT_STATUSES = ["REPORTED", "UNDER_INVESTIGATION", "RESOLVED", "CLOSED"];

const incidentCreateSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters"),
  description: z.string().trim().min(1, "Description is required"),
  category: z.enum(INCIDENT_CATEGORIES),
  severity: z.enum(INCIDENT_SEVERITIES),
  location: z.string().trim().min(1, "Location is required"),
  dateOccurred: z.coerce.date(),
  reportedById: z.string().uuid("Invalid staff reference"),
  assignedToId: z.string().uuid("Invalid staff reference").optional().nullable(),
});

const incidentUpdateSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").optional(),
  description: z.string().trim().min(1, "Description is required").optional(),
  category: z.enum(INCIDENT_CATEGORIES).optional(),
  severity: z.enum(INCIDENT_SEVERITIES).optional(),
  location: z.string().trim().min(1, "Location is required").optional(),
  dateOccurred: z.coerce.date().optional(),
  assignedToId: z.string().uuid("Invalid staff reference").optional().nullable(),
  resolutionNotes: z.string().trim().optional().nullable(),
});

const incidentTimelineEntrySchema = z.object({
  authorId: z.string().uuid("Invalid staff reference"),
  note: z.string().trim().min(1, "Note is required"),
  statusChangeTo: z.enum(INCIDENT_STATUSES).optional().nullable(),
});

const SHIFT_TYPES = ["MORNING", "AFTERNOON", "NIGHT"];
const SHIFT_STATUSES = ["SCHEDULED", "COMPLETED", "MISSED", "SWAPPED"];

const shiftCreateSchema = z.object({
  staffId: z.string().uuid("Invalid staff reference"),
  shiftDate: z.coerce.date(),
  shiftType: z.enum(SHIFT_TYPES),
  location: z.string().trim().min(1, "Location is required"),
  status: z.enum(SHIFT_STATUSES).optional(),
  notes: z.string().trim().optional().nullable(),
});

const shiftUpdateSchema = shiftCreateSchema.partial();

const ASSET_CATEGORIES = [
  "ELECTRONICS",
  "FURNITURE",
  "VEHICLE",
  "SECURITY_EQUIPMENT",
  "IT_EQUIPMENT",
  "OTHER",
];
const ASSET_STATUSES = [
  "IN_USE",
  "IN_STORAGE",
  "UNDER_MAINTENANCE",
  "DECOMMISSIONED",
  "LOST_OR_STOLEN",
];

const assetCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required"),
  category: z.enum(ASSET_CATEGORIES),
  location: z.string().trim().min(1, "Location is required"),
  assignedToId: z.string().uuid("Invalid staff reference").optional().nullable(),
  status: z.enum(ASSET_STATUSES).optional(),
  purchaseDate: z.coerce.date().optional().nullable(),
  value: z.coerce.number().nonnegative("Value must be zero or positive").optional().nullable(),
  serialNumber: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

const assetUpdateSchema = assetCreateSchema.partial();

const assetLogEntrySchema = z.object({
  authorId: z.string().uuid("Invalid staff reference"),
  note: z.string().trim().min(1, "Note is required"),
  statusChangeTo: z.enum(ASSET_STATUSES).optional().nullable(),
});

const userCreateSchema = registerSchema.extend({
  role: z.enum(ROLES),
  staffId: z.string().uuid("Invalid staff reference").optional().nullable(),
});

const userUpdateSchema = z.object({
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
  staffId: z.string().uuid("Invalid staff reference").optional().nullable(),
});

module.exports = {
  ROLES,
  registerSchema,
  loginSchema,
  DEPARTMENTS,
  STAFF_STATUSES,
  staffCreateSchema,
  staffUpdateSchema,
  INCIDENT_CATEGORIES,
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
  incidentCreateSchema,
  incidentUpdateSchema,
  incidentTimelineEntrySchema,
  SHIFT_TYPES,
  SHIFT_STATUSES,
  shiftCreateSchema,
  shiftUpdateSchema,
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  assetCreateSchema,
  assetUpdateSchema,
  assetLogEntrySchema,
  userCreateSchema,
  userUpdateSchema,
};
