export const MAX_PRODUCT_IMAGE_BYTES = 4 * 1024 * 1024;

export const fieldClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-brand";
export const primaryClass =
  "min-h-11 rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60";
export const secondaryClass =
  "min-h-11 rounded-xl border border-border bg-surface px-4 py-2.5 font-medium hover:bg-surface-2 disabled:opacity-60";

export function positiveInteger(value: unknown): number | null {
  if (typeof value === "string" && /^\d+$/.test(value)) value = Number(value);
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}
