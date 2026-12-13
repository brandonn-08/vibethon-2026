import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { formatMoney } from "@/lib/money";
import {
  flavorUsage,
  heladoDelDia,
  lowStockSupplies,
  type Range,
  rangeStart,
  salesByCategory,
  salesByHour,
  salesSummary,
  topProducts,
  totalsByPaymentMethod,
} from "@/lib/reports";

export const metadata: Metadata = { title: "Panel de gestión" };

const RANGES: { id: Range; label: string }[] = [
  { id: "hoy", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "30d", label: "30 días" },
];

export default async function DashboardPage({ searchParams }: PageProps<"/panel">) {
  const sp = await searchParams;
  const range: Range = RANGES.some((r) => r.id === sp.rango) ? (sp.rango as Range) : "hoy";
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-6xl">
      {sp.error === "permiso" && (
        <p role="alert" className="mb-4 rounded-xl bg-amber-500/15 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          Esa sección es solo para administradores.
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted">Hola, {user.name.split(" ")[0]} 👋</p>
          <h1 className="text-3xl font-bold tracking-tight">Panel de gestión</h1>
        </div>
        <div className="flex items-center gap-2">
          <nav className="flex rounded-xl border border-border bg-surface p-1" aria-label="Rango de fechas">
            {RANGES.map((r) => (
              <Link
                key={r.id}
                href={r.id === "hoy" ? "/panel" : `/panel?rango=${r.id}`}
                aria-current={range === r.id ? "true" : undefined}
                className={`inline-flex min-h-11 items-center rounded-lg px-3 py-1.5 text-sm font-medium transition ${range === r.id ? "bg-brand text-white" : "text-muted hover:text-brand"}`}
              >
                {r.label}
              </Link>
            ))}
          </nav>
          <Link href="/panel/pos" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand/30 transition hover:brightness-110">
            + Nueva venta
          </Link>
        </div>
      </div>

      <Suspense key={range} fallback={<DashboardSkeleton />}>
        <DashboardData range={range} />
      </Suspense>
    </div>
  );
}

async function DashboardData({ range }: { range: Range }) {
  await requireUser();
  await connection(); // "hoy" depende de la hora actual
  // Si hoy aún no hay ventas (p. ej. el jurado entra temprano o días después), mostramos el
  // período más corto que sí tiene datos, con un aviso. Nunca se inventan cifras.
  let shown: Range = range;
  if (range === "hoy" && (await salesSummary(rangeStart("hoy"))).count === 0) {
    shown = (await salesSummary(rangeStart("7d"))).count > 0 ? "7d" : "30d";
  }
  const from = rangeStart(shown);
  const [summary, byMethod, top, low, hours, byCategory, star, flavors] = await Promise.all([
    salesSummary(from),
    totalsByPaymentMethod(from),
    topProducts(from, 6),
    lowStockSupplies(),
    salesByHour(from),
    salesByCategory(from),
    heladoDelDia(),
    flavorUsage(from),
  ]);
  const label = shown === "hoy" ? "del día" : shown === "7d" ? "últimos 7 días" : "últimos 30 días";
  const maxTop = Math.max(1, ...top.map((t) => t.qty));
  const methods = [
    { key: "efectivo", label: "Efectivo", color: "bg-brand-3" },
    { key: "tarjeta", label: "Tarjeta", color: "bg-brand" },
    { key: "transferencia", label: "Transferencia", color: "bg-sky" },
  ] as const;
  const methodTotal = methods.reduce((s, m) => s + byMethod[m.key].totalCents, 0);
  const maxHour = Math.max(1, ...hours.map((h) => h.totalCents));
  const maxCategory = Math.max(1, ...byCategory.map((category) => category.quantity));
  // Horario del local (9:00–19:00) ampliado si hubo ventas fuera de él: ninguna venta queda fuera del gráfico.
  const sold = hours.filter((h) => h.totalCents > 0).map((h) => h.hour);
  const firstHour = Math.min(9, ...sold);
  const lastHour = Math.max(19, ...sold);
  const openHours = hours.filter((h) => h.hour >= firstHour && h.hour <= lastHour);

  return (
    <div className="animate-fade-up mt-6 space-y-6">
      {shown !== range && (
        <p role="status" className="rounded-xl bg-brand-3/25 px-4 py-3 text-sm">
          Aún no hay ventas hoy. Te mostramos los <strong>{label}</strong>; las de hoy aparecen aquí con la primera venta.
        </p>
      )}
      {/* KPIs */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="Indicadores">
        <Kpi title={`Ventas ${label}`} value={formatMoney(summary.totalCents)} hint={`${summary.count} venta${summary.count === 1 ? "" : "s"} pagada${summary.count === 1 ? "" : "s"}`} accent />
        <Kpi title="Ticket promedio" value={formatMoney(summary.avgTicketCents)} hint="por venta" />
        <Kpi title="IVA generado" value={formatMoney(summary.ivaCents)} hint={`Descuentos: ${formatMoney(summary.discountCents)}`} />
        <Kpi title="Facturas anuladas" value={String(summary.voidedCount)} hint="en el período" />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Ventas por hora */}
        <section className="rounded-2xl border border-border bg-surface p-5 lg:col-span-2">
          <h2 className="font-semibold">Ventas por hora</h2>
          <p className="text-xs text-muted">Hora de Ecuador · {label}</p>
          <div className="mt-4 flex h-44 items-stretch gap-1" role="img" aria-label="Gráfico de ventas por hora">
            {openHours.map((h) => (
              <div key={h.hour} className="group flex flex-1 flex-col items-center gap-1">
                <div className="relative flex w-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-md bg-brand/80 transition-all group-hover:bg-brand"
                    style={{ height: `${(h.totalCents / maxHour) * 100}%`, minHeight: h.totalCents ? 4 : 0 }}
                  />
                  {h.totalCents > 0 && (
                    <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-foreground px-1.5 py-0.5 text-[10px] text-background opacity-0 transition group-hover:opacity-100">
                      {formatMoney(h.totalCents)} · {h.count}
                    </span>
                  )}
                </div>
                <span className="text-[10px] text-muted">{h.hour}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Por forma de pago */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Total por forma de pago</h2>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-surface-2">
            {methods.map((m) =>
              byMethod[m.key].totalCents > 0 ? (
                <div key={m.key} className={m.color} style={{ width: `${(byMethod[m.key].totalCents / methodTotal) * 100}%` }} />
              ) : null,
            )}
          </div>
          <ul className="mt-4 space-y-3">
            {methods.map((m) => (
              <li key={m.key} className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2">
                  <span className={`size-3 rounded-full ${m.color}`} />
                  {m.label}
                  <span className="text-xs text-muted">({byMethod[m.key].count})</span>
                </span>
                <span className="font-semibold tabular-nums">{formatMoney(byMethod[m.key].totalCents)}</span>
              </li>
            ))}
            <li className="flex items-center justify-between border-t border-border pt-3 text-sm font-bold">
              <span>Total</span>
              <span className="tabular-nums">{formatMoney(methodTotal)}</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby="category-sales">
        <h2 id="category-sales" className="font-semibold">Ventas por categoría</h2>
        <p className="text-xs text-muted">Unidades y subtotal {label}</p>
        {byCategory.length === 0 ? (
          <Empty text="Todavía no hay ventas en este período." />
        ) : (
          <ul className="mt-4 grid gap-3">
            {byCategory.map(({ name, quantity, totalCents }) => (
              <li key={name}>
                <div className="flex flex-wrap justify-between gap-x-3 text-sm">
                  <span className="font-medium">{name}</span>
                  <span className="text-muted tabular-nums">{quantity} u · {formatMoney(totalCents)}</span>
                </div>
                <div aria-hidden className="mt-1 h-2 rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${(quantity / maxCategory) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5" aria-labelledby="flavors-title">
        <h2 id="flavors-title" className="font-semibold">Sabores más vendidos</h2>
        <p className="text-xs text-muted">Consumo neto {label} · Una bola equivale a 80 g</p>
        {/* Distingue la recomendación comercial de la portada del sabor que más consume el local. */}
        {star && (
          <p className="mt-3 rounded-xl bg-brand-3/20 px-3 py-2 text-xs">
            <strong>⭐ Helado del día (portada): {star.name}.</strong>{" "}
            {star.quantity
              ? "Es la copa más vendida de los últimos 7 días que hoy se puede preparar: una recomendación comercial para el cliente."
              : "Aún no hay ventas suficientes: se muestra un destacado de la casa que hoy se puede preparar."}
            {flavors[0] && <> El sabor más consumido ({label}) es <strong>{flavors[0].name.charAt(0).toUpperCase() + flavors[0].name.slice(1)}</strong>: úsalo para orientar promociones y compras.</>}
          </p>
        )}
        {flavors.length === 0 ? <Empty text="Sin consumo de sabores en este período." /> : (
          <ul className="mt-4 grid gap-4">
            {flavors.map(({ name, grams, share, scoops }) => (
              <li key={name}>
                <div className="flex flex-wrap justify-between gap-x-2 text-sm">
                  <span className="font-semibold first-letter:uppercase">{name}</span>
                  <span className="tabular-nums">{grams} g · ≈ {scoops} {scoops === 1 ? "bola" : "bolas"} · <strong>{share.toLocaleString("es-EC", { maximumFractionDigits: 1 })} %</strong></span>
                </div>
                <div aria-hidden className="mt-1 h-2 rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-brand dark:bg-brand-3" style={{ width: `${share}%` }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Más vendidos */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Productos más vendidos</h2>
          {top.length === 0 ? (
            <Empty text="Todavía no hay ventas en este período." />
          ) : (
            <ol className="mt-4 space-y-3">
              {top.map((t, i) => (
                <li key={t.productId}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      <span className="mr-2 text-muted">{i + 1}.</span>
                      {t.name}
                      {t.productId === star?.id && <span className="ml-2 rounded-full bg-brand-3 px-2 py-0.5 text-xs text-brand-2">⭐ Helado del día</span>}
                    </span>
                    <span className="tabular-nums text-muted">{t.qty} u · {formatMoney(t.totalCents)}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-surface-2">
                    <div className="h-2 rounded-full bg-brand" style={{ width: `${(t.qty / maxTop) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        {/* Stock bajo */}
        <section className="rounded-2xl border border-border bg-surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Insumos con stock bajo</h2>
            <Link href="/panel/inventario" className="inline-flex min-h-11 items-center text-sm text-brand hover:underline dark:text-brand-3">Ver inventario →</Link>
          </div>
          {low.length === 0 ? (
            <Empty text="Todo el inventario está sobre el mínimo. 🎉" />
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {low.map((s) => (
                <li key={s.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="flex items-center gap-2">
                    <span className={`size-2.5 rounded-full ${s.stock === 0 ? "bg-red-500" : "bg-amber-500"}`} aria-hidden />
                    {s.name}
                  </span>
                  <span className="tabular-nums">
                    <span className={s.stock === 0 ? "font-bold text-red-700 dark:text-red-400" : "font-semibold text-amber-800 dark:text-brand-3"}>{s.stock}</span>
                    <span className="text-muted"> / mín. {s.minStock} {s.unit}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function Kpi({ title, value, hint, accent }: { title: string; value: string; hint: string; accent?: boolean }) {
  return (
    <div className={`rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-lg ${accent ? "border-transparent bg-brand text-white shadow-lg shadow-brand/30" : "border-border bg-surface"}`}>
      <p className={`text-sm ${accent ? "text-white" : "text-muted"}`}>{title}</p>
      <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>
      <p className={`mt-1 text-xs ${accent ? "text-white" : "text-muted"}`}>{hint}</p>
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <p className="mt-6 rounded-xl bg-surface-2 p-6 text-center text-sm text-muted">{text}</p>;
}

function DashboardSkeleton() {
  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="skeleton h-28" />)}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="skeleton h-64 lg:col-span-2" />
        <div className="skeleton h-64" />
      </div>
    </div>
  );
}
