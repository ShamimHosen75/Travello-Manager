import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Calendar date (YYYY-MM-DD) in the user's local time zone, `days` from today.
 *
 * Do not use `toISOString().slice(0, 10)` for this: that is the UTC date, which
 * is yesterday's date for users east of UTC (e.g. Asia/Dhaka) before 06:00.
 */
export function localDateISO(days = 0, from: Date = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
}
