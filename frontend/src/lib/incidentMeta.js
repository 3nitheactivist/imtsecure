export const CATEGORY_LABELS = {
  THEFT: "Theft",
  VANDALISM: "Vandalism",
  ASSAULT: "Assault",
  TRESPASSING: "Trespassing",
  FIRE_SAFETY: "Fire Safety",
  MEDICAL_EMERGENCY: "Medical Emergency",
  TRAFFIC_VIOLATION: "Traffic Violation",
  SUSPICIOUS_ACTIVITY: "Suspicious Activity",
  OTHER: "Other",
};

export const SEVERITY_LABELS = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const SEVERITY_BADGE_CLASSES = {
  LOW: "border-transparent bg-muted text-muted-foreground",
  MEDIUM:
    "border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  HIGH: "border-transparent bg-orange-100 text-orange-800 dark:bg-orange-900/40 dark:text-orange-300",
  CRITICAL: "border-transparent bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};

export const STATUS_LABELS = {
  REPORTED: "Reported",
  UNDER_INVESTIGATION: "Under Investigation",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const STATUS_BADGE_CLASSES = {
  REPORTED: "border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  UNDER_INVESTIGATION:
    "border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
  RESOLVED: "border-transparent bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  CLOSED: "border-transparent bg-muted text-muted-foreground",
};
