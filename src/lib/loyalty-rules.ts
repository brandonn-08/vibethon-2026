// Programa de puntos: "cada 10 compras, un helado gratis" (anexo de las bases).
// Este archivo NO importa nada del servidor: el POS lo usa para mostrar el mismo
// cálculo que el servidor vuelve a hacer con precios de la base.

/** Compras pagadas necesarias para ganar un helado gratis. */
export const LOYALTY_EVERY = 10;

/** Tipos de categoría que cuentan como "helado" para el premio. */
export const REWARD_KINDS = ["copa", "cono", "sabor"] as const;

export type LoyaltyStatus = {
  /** Compras pagadas (no anuladas) del cliente. */
  purchases: number;
  /** Premios ya canjeados en ventas pagadas. */
  redeemed: number;
  /** Premios disponibles para canjear. */
  available: number;
  /** Compras acumuladas hacia el próximo premio (0..9). */
  progress: number;
};

export function loyaltyFrom(purchases: number, redeemed: number): LoyaltyStatus {
  return {
    purchases,
    redeemed,
    available: Math.max(0, Math.floor(purchases / LOYALTY_EVERY) - redeemed),
    progress: purchases % LOYALTY_EVERY,
  };
}

/** El premio es UNA unidad del helado más caro del pedido (0 si no hay helados). */
export function rewardCentsFor(lines: { unitPriceCents: number; kind: string }[]): number {
  return lines
    .filter((l) => (REWARD_KINDS as readonly string[]).includes(l.kind))
    .reduce((max, l) => Math.max(max, l.unitPriceCents), 0);
}
