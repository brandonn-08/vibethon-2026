const integerFormat = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 0 });

export function parseInteger(value: unknown): number | null {
  if (typeof value !== "string" || !/^[+-]?\d+$/.test(value.trim())) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

export function formatQuantity(quantity: number, unit: string) {
  const label = unit === "unidad" && Math.abs(quantity) !== 1 ? "unidades" : unit;
  return `${integerFormat.format(quantity)} ${label}`;
}
