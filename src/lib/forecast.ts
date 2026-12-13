import "server-only";
import { db } from "@/db";
import { sql } from "drizzle-orm";

/*
 * Inventario predictivo: «al ritmo actual, este insumo se agota en N días».
 * Solo estadística sobre datos REALES de la base (sin APIs externas):
 *   consumo neto = movimientos de venta − devoluciones por anulación, en la ventana;
 *   ritmo diario = consumo neto / días observados;
 *   días hasta agotarse = stock actual / ritmo diario.
 * La ventana es común a todos los insumos: últimos 7 días, o desde la primera venta
 * pagada si el negocio lleva menos tiempo registrando (así un insumo usado por primera
 * vez hace una hora no aparenta un ritmo enorme). Mínimo 1 día para no exagerar el
 * ritmo justo después de abrir.
 */

export const FORECAST_WINDOW_DAYS = 7;
/** Ventas distintas que deben haber usado el insumo para mostrar una estimación. */
export const FORECAST_MIN_SALES = 3;

export type SupplyForecast = {
  /** Consumo promedio por día, en la unidad base del insumo. */
  dailyUse: number;
  /** Días hasta agotarse al ritmo actual (puede ser < 1). */
  daysLeft: number;
  /** Ventas distintas que usaron el insumo en la ventana. */
  sales: number;
};

export type Forecast = {
  windowDays: number;
  totalSales: number;
  bySupply: Map<number, SupplyForecast>;
};

export async function supplyForecast(): Promise<Forecast> {
  const now = Math.floor(Date.now() / 1000);
  const windowStart = now - FORECAST_WINDOW_DAYS * 86400;

  const [first] = await db.all<{ first: number | null; total: number }>(sql`
    select min(paid_at) as first, count(*) as total
    from sales where status = 'pagada' and paid_at >= ${windowStart}`);
  const firstPaid = first?.first == null ? null : Number(first.first);
  const totalSales = Number(first?.total ?? 0);
  const start = firstPaid == null ? now : Math.max(windowStart, firstPaid);
  const windowDays = Math.max(1, (now - start) / 86400);

  const rows = await db.all<{ id: number; stock: number; used: number; sales: number }>(sql`
    select s.id as id, s.stock as stock,
      -coalesce(sum(case when m.type in ('venta', 'anulacion') then m.quantity end), 0) as used,
      count(distinct case when m.type = 'venta' then m.sale_id end) as sales
    from supplies s
    left join stock_movements m on m.supply_id = s.id and m.created_at >= ${start}
    group by s.id`);

  const bySupply = new Map<number, SupplyForecast>();
  for (const row of rows) {
    const used = Number(row.used);
    const count = Number(row.sales);
    if (count < FORECAST_MIN_SALES || used <= 0) continue;
    const dailyUse = used / windowDays;
    bySupply.set(Number(row.id), { dailyUse, daysLeft: Math.max(0, Number(row.stock)) / dailyUse, sales: count });
  }
  return { windowDays, totalSales, bySupply };
}
