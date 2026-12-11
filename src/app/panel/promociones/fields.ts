export const IMAGE_MAX_BYTES = 4 * 1024 * 1024;
export const BADGE_MAX_LENGTH = 24;

export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-brand";
export const primaryClass =
  "min-h-11 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60";
export const secondaryClass =
  "min-h-11 rounded-xl border border-border bg-surface px-4 py-2.5 font-medium hover:bg-surface-2 disabled:opacity-60";

const dateInputFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Guayaquil",
  dateStyle: "short",
});

export function dateInputValue(date: Date | null) {
  return date ? dateInputFormat.format(date) : "";
}

export function promotionDate(value: string, endOfDay = false): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000-")) return null;
  const time = endOfDay ? "23:59:59" : "00:00:00";
  const date = new Date(`${value}T${time}-05:00`);
  return Number.isFinite(date.getTime()) && dateInputValue(date) === value ? date : null;
}

export function parseId(value: string) {
  if (!/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}
