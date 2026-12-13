import { asc, desc, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db, supplies } from "@/db";
import { requireUser } from "@/lib/auth";
import { type Forecast, type SupplyForecast, supplyForecast } from "@/lib/forecast";
import { MovementForm } from "./forms";
import { formatQuantity } from "./quantity";

export const metadata: Metadata = { title: "Inventario" };

export default function InventoryPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<div className="skeleton h-96" />}>
        <Inventory />
      </Suspense>
    </div>
  );
}

async function Inventory() {
  const user = await requireUser();
  const admin = user.role === "admin";
  const rows = await db
    .select()
    .from(supplies)
    .orderBy(
      desc(sql`${supplies.stock} <= ${supplies.minStock}`),
      asc(sql`cast(${supplies.stock} as real) / max(${supplies.minStock}, 1)`),
      asc(supplies.name),
    );
  const forecast = await supplyForecast();
  const options = admin ? rows.map(({ id, name, unit }) => ({ id, name, unit })) : [];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold tracking-tight">Inventario</h1>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Link href="/panel/inventario/movimientos" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-4 py-2.5 font-semibold hover:bg-surface-2">
            Ver movimientos
          </Link>
          {admin && (
            <Link href="/panel/inventario/nuevo" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:brightness-110">
              + Nuevo insumo
            </Link>
          )}
        </div>
      </div>

      {admin && (
        <div className="mt-5 grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <h2 className="text-lg font-semibold">Ingreso de mercadería</h2>
            <MovementForm supplies={options} type="ingreso" />
          </section>
          <details className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
            <summary className="min-h-11 cursor-pointer content-center text-lg font-semibold">Ajustar stock</summary>
            <MovementForm supplies={options} type="ajuste" />
          </details>
        </div>
      )}

      {rows.length > 0 && <ForecastCard forecast={forecast} rows={rows} />}

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface-2 p-8 text-center text-muted">Aún no hay insumos registrados.</p>
      ) : (
        <div className="relative mt-6 max-w-full overflow-x-auto rounded-2xl border border-border bg-surface" tabIndex={0} role="region" aria-label="Existencias de insumos">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Insumo</th>
                <th scope="col" className="px-4 py-3">Stock actual</th>
                <th scope="col" className="px-4 py-3">Mínimo</th>
                <th scope="col" className="px-4 py-3">Nivel de stock</th>
                <th scope="col" className="px-4 py-3">Se agota en</th>
                {admin && <th scope="col" className="px-4 py-3"><span className="sr-only">Acciones</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ id, name, stock, minStock, unit, active }) => (
                <tr key={id}>
                  <th scope="row" className="px-4 py-3 text-left font-semibold">
                    <Link href={`/panel/inventario/movimientos?insumo=${id}`} className="inline-flex min-h-11 items-center hover:underline">
                      {name}
                    </Link>
                    {!active && <span className="block text-xs font-normal text-muted">Inactivo</span>}
                  </th>
                  <td className="px-4 py-3 font-semibold whitespace-nowrap tabular-nums">{formatQuantity(stock, unit)}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted tabular-nums">{formatQuantity(minStock, unit)}</td>
                  <td className="min-w-52 px-4 py-3"><StockLevel stock={stock} minStock={minStock} unit={unit} /></td>
                  <td className="px-4 py-3"><DaysLeft f={forecast.bySupply.get(id)} unit={unit} /></td>
                  {admin && (
                    <td className="px-4 py-3">
                      <Link href={`/panel/inventario/${id}`} aria-label={`Editar ${name}`} className="inline-flex min-h-11 items-center rounded-lg border border-border px-3 py-2 font-medium hover:bg-surface-2">
                        Editar
                      </Link>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function StockLevel({ stock, minStock, unit }: { stock: number; minStock: number; unit: string }) {
  const low = stock <= minStock;
  const maximum = Math.max(1, minStock);
  const level = Math.min(stock, maximum);
  const barColor = low ? "bg-amber-500" : "bg-brand";
  const badgeColor = stock === 0
    ? "bg-red-500/15 text-red-700 dark:text-red-400"
    : "bg-amber-500/15 text-amber-800 dark:text-amber-300";

  return (
    <div className="grid gap-1.5">
      <div
        role="meter"
        aria-label="Stock respecto al mínimo"
        aria-valuemin={0}
        aria-valuemax={maximum}
        aria-valuenow={level}
        aria-valuetext={`${formatQuantity(stock, unit)} en stock, mínimo de ${formatQuantity(minStock, unit)}`}
        className="h-2 overflow-hidden rounded-full bg-surface-2"
      >
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${100 * level / maximum}%` }} />
      </div>
      {low && (
        <>
          <span className={`w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${badgeColor}`}>Stock bajo</span>
          <p className="text-xs text-muted">Sugerencia de reposición: {formatQuantity(Math.max(0, 2 * minStock - stock), unit)}</p>
        </>
      )}
    </div>
  );
}

const dayFormat = new Intl.NumberFormat("es-EC", { maximumFractionDigits: 1 });
const ALERT_DAYS = 3;

function daysLabel(days: number) {
  if (days < 1) return "menos de 1 día";
  if (days > 60) return "más de 60 días";
  const n = days < 10 ? Math.round(days * 10) / 10 : Math.round(days);
  return `≈ ${dayFormat.format(n)} ${n === 1 ? "día" : "días"}`;
}

function riskColor(days: number) {
  if (days <= 2) return "text-red-700 dark:text-red-400";
  if (days <= 5) return "text-amber-800 dark:text-amber-300";
  return "";
}

function DaysLeft({ f, unit }: { f?: SupplyForecast; unit: string }) {
  if (!f) return <span className="text-xs text-muted">Sin datos suficientes</span>;
  return (
    <div className="grid gap-0.5 whitespace-nowrap">
      <span className={`font-semibold ${riskColor(f.daysLeft)}`}>{daysLabel(f.daysLeft)}</span>
      <span className="text-xs text-muted tabular-nums">Consumo ≈ {formatQuantity(Math.round(f.dailyUse), unit)}/día</span>
    </div>
  );
}

type Row = { id: number; name: string; unit: string; active: boolean };

function ForecastCard({ forecast, rows }: { forecast: Forecast; rows: Row[] }) {
  const soon = rows
    .filter((r) => r.active)
    .map((r) => ({ ...r, f: forecast.bySupply.get(r.id) }))
    .filter((r): r is Row & { f: SupplyForecast } => !!r.f && r.f.daysLeft <= ALERT_DAYS)
    .sort((a, b) => a.f.daysLeft - b.f.daysLeft)
    .slice(0, 5);
  const days = dayFormat.format(Math.round(forecast.windowDays * 10) / 10);

  return (
    <section aria-labelledby="forecast-title" className="mt-6 rounded-2xl border border-border bg-surface p-4 sm:p-5">
      <h2 id="forecast-title" className="text-lg font-semibold">📈 Pronóstico de agotamiento</h2>
      <p className="mt-1 text-sm text-muted">
        Al ritmo de las {forecast.totalSales} ventas pagadas de {forecast.windowDays <= 1 ? "el último día" : `los últimos ${days} días`}.
        Estimación estadística con los movimientos reales de inventario.
      </p>
      {forecast.bySupply.size === 0 ? (
        <p className="mt-3 text-sm">Aún no hay suficientes ventas para estimar. Cada venta cobrada mejora el cálculo.</p>
      ) : soon.length === 0 ? (
        <p className="mt-3 text-sm">✅ Ningún insumo se agota en los próximos {ALERT_DAYS} días al ritmo actual.</p>
      ) : (
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {soon.map(({ id, name, unit, f }) => (
            <li key={id} className="rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <span className="font-semibold">{name}</span>: se agota en{" "}
              <span className={`font-semibold ${riskColor(f.daysLeft)}`}>{daysLabel(f.daysLeft)}</span>
              <span className="block text-xs text-muted">Consumo ≈ {formatQuantity(Math.round(f.dailyUse), unit)}/día · {f.sales} ventas</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
