export const SHIFT_TYPES = ["MORNING", "AFTERNOON", "NIGHT"];

export const SHIFT_TYPE_LABELS = {
  MORNING: "Morning",
  AFTERNOON: "Afternoon",
  NIGHT: "Night",
};

export const STATUS_LABELS = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  MISSED: "Missed",
  SWAPPED: "Swapped",
};

export const STATUS_BADGE_CLASSES = {
  SCHEDULED: "border-transparent bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  COMPLETED:
    "border-transparent bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  MISSED: "border-transparent bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  SWAPPED:
    "border-transparent bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-300",
};

export function toDateStr(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getMonday(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}
