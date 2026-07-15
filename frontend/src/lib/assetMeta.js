export const CATEGORY_LABELS = {
  ELECTRONICS: "Electronics",
  FURNITURE: "Furniture",
  VEHICLE: "Vehicle",
  SECURITY_EQUIPMENT: "Security Equipment",
  IT_EQUIPMENT: "IT Equipment",
  OTHER: "Other",
};

export const STATUS_LABELS = {
  IN_USE: "In Use",
  IN_STORAGE: "In Storage",
  UNDER_MAINTENANCE: "Under Maintenance",
  DECOMMISSIONED: "Decommissioned",
  LOST_OR_STOLEN: "Lost or Stolen",
};

export const STATUS_BADGE_CLASSES = {
  IN_USE: "border-transparent bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  IN_STORAGE: "border-transparent bg-muted text-muted-foreground",
  UNDER_MAINTENANCE:
    "border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  DECOMMISSIONED: "border-transparent bg-muted text-muted-foreground",
  LOST_OR_STOLEN: "border-transparent bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};
