import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { db, invoices, payments, saleItems, sales, stockMovements, supplies, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatInvoiceNumber, formatMoney, formatRate } from "@/lib/money";
import { getSettings } from "@/lib/settings";
import { PrintButton, VoidForm } from "./client";

export const metadata: Metadata = { title: "Factura" };

const METHOD_LABEL = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia" } as const;
const ID_LABEL = { consumidor_final: "Consumidor final", cedula: "Cédula", ruc: "RUC", pasaporte: "Pasaporte" } as const;
const fmtDate = (d: Date) =>
  d.toLocaleString("es-EC", { timeZone: "America/Guayaquil", dateStyle: "medium", timeStyle: "short" });
const qrDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Guayaquil", dateStyle: "short" });

export default function InvoicePage({ params, searchParams }: PageProps<"/panel/facturas/[id]">) {
  return (
    <Suspense fallback={<div className="skeleton mx-auto h-[40rem] max-w-3xl" />}>
      <InvoiceDetail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function InvoiceDetail({ params, searchParams }: Pick<PageProps<"/panel/facturas/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const sp = await searchParams;
  const invoiceId = Number(id);
  if (!Number.isInteger(invoiceId)) notFound();

  const user = await requireUser();
  const [record] = await db
    .select({ inv: invoices, saleCreatedAt: sales.createdAt, kitchenStatus: sales.kitchenStatus,
      kitchenUpdatedAt: sales.kitchenUpdatedAt, trackToken: sales.trackToken, rewardCents: sales.rewardCents })
    .from(invoices)
    .innerJoin(sales, eq(invoices.saleId, sales.id))
    .where(eq(invoices.id, invoiceId))
    .limit(1);
  if (!record) notFound();
  const { inv, rewardCents } = record;

  const [items, attempts, movements, store, [issuer]] = await Promise.all([
    db.select().from(saleItems).where(eq(saleItems.saleId, inv.saleId)).orderBy(asc(saleItems.id)),
    db.select().from(payments).where(eq(payments.saleId, inv.saleId)).orderBy(asc(payments.id)),
    db
      .select({ id: stockMovements.id, createdAt: stockMovements.createdAt, type: stockMovements.type, quantity: stockMovements.quantity, stockAfter: stockMovements.stockAfter, name: supplies.name, unit: supplies.unit })
      .from(stockMovements)
      .innerJoin(supplies, eq(supplies.id, stockMovements.supplyId))
      .where(eq(stockMovements.saleId, inv.saleId))
      .orderBy(asc(stockMovements.id)),
    getSettings(),
    db.select({ name: users.name }).from(users).where(eq(users.id, inv.issuedBy)),
  ]);
  const approved = attempts.find((p) => p.id === inv.paymentId);
  const voided = inv.status === "anulada";
  const number = formatInvoiceNumber(inv.number);
  const events = [
    { at: record.saleCreatedAt, label: "Venta creada" },
    ...attempts.map(payment => ({
      at: payment.createdAt,
      label: `${METHOD_LABEL[payment.method]} · ${payment.status === "aprobado" ? "Pago aprobado" : "Pago rechazado"}`,
    })),
    { at: inv.createdAt, label: "Factura emitida" },
  ];
  const outputs = movements.filter(m => m.type === "venta");
  const lastOutput = outputs.at(-1);
  if (lastOutput) events.push({
    at: lastOutput.createdAt,
    label: outputs.length === 1 ? "1 insumo descontado" : `${outputs.length} insumos descontados`,
  });
  if (record.kitchenStatus && record.kitchenUpdatedAt) {
    const stage = { en_preparacion: "En preparación", listo: "Listo", entregado: "Entregado" };
    events.push({ at: record.kitchenUpdatedAt, label: "Cocina · " + stage[record.kitchenStatus] });
  }
  if (inv.voidedAt) events.push({ at: inv.voidedAt, label: "Factura anulada" });
  events.sort((a, b) => a.at.getTime() - b.at.getTime());

  const qrAmount = voided ? "ANULADA" : `TOTAL ${(inv.totalCents / 100).toFixed(2)}`;
  const h = await headers();
  const qrText = record.trackToken
    ? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/pedido/${record.trackToken}`
    : `ROSINELDA|FACTURA ${number}|${qrAmount}|${qrDate.format(inv.createdAt)}|DEMO SIN VALOR TRIBUTARIO`;
  const qrSvg = await QRCode.toString(qrText, { type: "svg", margin: record.trackToken ? 4 : 0 });

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link href="/panel/facturas" className="inline-flex min-h-11 items-center text-sm text-muted hover:underline">← Facturas</Link>
        <div className="flex gap-2">
          <Link href="/panel/pos" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 py-2 text-sm font-semibold hover:border-brand hover:text-brand">Nueva venta</Link>
          <PrintButton auto={sp.imprimir === "1"} />
        </div>
      </div>

      {/* ── Comprobante ── */}
      <article className="print-area relative overflow-hidden rounded-3xl border border-border bg-white p-4 text-zinc-900 shadow-xl sm:p-10">
        {voided && (
          <div aria-hidden className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="-rotate-12 rounded-2xl border-8 border-red-500/40 px-8 py-2 text-7xl font-black tracking-widest text-red-500/40">ANULADA</span>
          </div>
        )}
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-6">
          <div className="flex items-center gap-4">
            <Logo size={80} />
            <div className="text-sm">
              <p className="text-2xl font-extrabold text-[#61340E]">{store.store_name}</p>
              <p className="text-zinc-500">{store.store_tagline}</p>
              <p>RUC: {store.store_ruc}</p>
              <p className="text-zinc-500">{store.store_address}</p>
            </div>
          </div>
          <div className="rounded-2xl bg-zinc-100 p-4 text-right text-sm">
            <h1>
              <span className="block text-xs uppercase tracking-widest text-zinc-600">Factura</span>{" "}
              <span className="block font-mono text-lg font-bold">{number}</span>
            </h1>
            <p className="text-zinc-600">{fmtDate(inv.createdAt)}</p>
            <p className="mt-1 text-xs text-zinc-700">Comprobante de demostración · sin validez tributaria</p>
          </div>
        </header>

        <section className="grid gap-1 border-b border-zinc-200 py-4 text-sm sm:grid-cols-2">
          <p><span className="text-zinc-500">Cliente:</span> <strong>{inv.customerName}</strong></p>
          <p><span className="text-zinc-500">{ID_LABEL[inv.customerIdType]}:</span> {inv.customerIdNumber}</p>
          {inv.customerEmail && <p><span className="text-zinc-500">Correo:</span> {inv.customerEmail}</p>}
          <p><span className="text-zinc-500">Atendido por:</span> {issuer?.name}</p>
        </section>

        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-zinc-600">
            <tr><th className="py-2">Cant.</th><th>Descripción</th><th className="text-right">P. unit.</th><th className="text-right">Total</th></tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {items.map((it) => (
              <tr key={it.id}>
                <td className="py-2 tabular-nums">{it.quantity}</td>
                <td className="[overflow-wrap:anywhere]">{it.productName}</td>
                <td className="text-right tabular-nums">{formatMoney(it.unitPriceCents)}</td>
                <td className="text-right tabular-nums">{formatMoney(it.lineTotalCents)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-6 border-t border-zinc-200 pt-4">
          <div className="text-sm">
            <p className="text-zinc-500">Forma de pago</p>
            <p className="font-semibold">{METHOD_LABEL[inv.paymentMethod]}</p>
            {approved?.cardLast4 && <p className="text-zinc-500">{approved.cardBrand} •••• {approved.cardLast4}</p>}
            {approved?.reference && <p className="font-mono text-zinc-500">Ref. {approved.reference}</p>}
            {approved?.receivedCents != null && (
              <p className="text-zinc-500">Recibido {formatMoney(approved.receivedCents)} · Vuelto {formatMoney(approved.changeCents ?? 0)}</p>
            )}
          </div>
          <dl className="w-64 space-y-1 text-sm tabular-nums">
            <div className="flex justify-between"><dt className="text-zinc-500">Subtotal</dt><dd>{formatMoney(inv.subtotalCents)}</dd></div>
            {inv.discountCents > 0 && <div className="flex justify-between"><dt className="text-zinc-500">Descuento</dt><dd>− {formatMoney(inv.discountCents)}</dd></div>}
            {rewardCents > 0 && (
              <div className="flex justify-between gap-2 text-xs text-zinc-700">
                <dt>🎁 Incluye helado gratis (programa de puntos):</dt>
                <dd className="whitespace-nowrap">− {formatMoney(rewardCents)}</dd>
              </div>
            )}
            <div className="flex justify-between"><dt className="text-zinc-500">Subtotal {formatRate(inv.ivaRateBp)}</dt><dd>{formatMoney(inv.taxableCents)}</dd></div>
            <div className="flex justify-between"><dt className="text-zinc-500">IVA {formatRate(inv.ivaRateBp)}</dt><dd>{formatMoney(inv.ivaCents)}</dd></div>
            <div className="flex justify-between border-t border-zinc-300 pt-2 text-lg font-bold"><dt>Total</dt><dd>{formatMoney(inv.totalCents)}</dd></div>
          </dl>
        </div>

        {voided && (
          <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            Anulada el {inv.voidedAt ? fmtDate(inv.voidedAt) : ""} · Motivo: {inv.voidReason}
          </p>
        )}
        <figure className="mt-6 grid break-inside-avoid justify-items-center">
          <div
            role="img"
            aria-label="Código QR de demostración"
            className="size-40 bg-white p-4 [&>svg]:block [&>svg]:size-full"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <figcaption className="text-center text-xs text-zinc-600">{record.trackToken ? "Escanea para seguir tu pedido · DEMO SIN VALOR TRIBUTARIO" : "Código de demostración · sin validez tributaria"}</figcaption>
        </figure>
        <p className="mt-4 text-center text-xs text-zinc-600">¡Gracias por tu visita! · {store.store_name} desde {store.store_since}</p>
      </article>

      {/* ── Trazabilidad (no se imprime) ── */}
      <section className="no-print mt-6 rounded-2xl border border-border bg-surface p-5" aria-labelledby="event-title">
        <h2 id="event-title" className="font-semibold">Línea de tiempo</h2>
        <ol className="mt-4 ml-1 border-l-2 border-border">
          {events.map(({ at, label }, i) => (
            <li key={i} className="relative flex flex-wrap items-center justify-between gap-x-3 pb-4 pl-5 text-sm last:pb-0">
              <span aria-hidden className="absolute top-1 -left-1.5 size-2.5 rounded-full bg-brand dark:bg-brand-3" />
              <span className="font-semibold">{label}</span>
              <time dateTime={at.toISOString()} className="text-xs text-muted tabular-nums">
                {at.toLocaleString("es-EC", { timeZone: "America/Guayaquil", dateStyle: "short", timeStyle: "medium" })}
              </time>
            </li>
          ))}
        </ol>
      </section>
      <div className="no-print mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Intentos de pago</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {attempts.map((p) => (
              <li key={p.id} className={`rounded-lg px-3 py-2 ${p.status === "aprobado" ? "bg-emerald-500/10" : "bg-red-500/10"}`}>
                <span className="font-semibold">{p.status === "aprobado" ? "✓" : "✗"} {METHOD_LABEL[p.method]}</span>
                <span className="text-muted"> · {p.message}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-2xl border border-border bg-surface p-5">
          <h2 className="font-semibold">Movimientos de inventario</h2>
          <ul className="mt-3 max-h-64 space-y-1 overflow-y-auto text-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex justify-between gap-2">
                <span>{m.name}</span>
                <span className={`tabular-nums ${m.quantity < 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                  {m.quantity > 0 ? "+" : ""}{m.quantity} {m.unit} <span className="text-muted">→ {m.stockAfter}</span>
                </span>
              </li>
            ))}
            {movements.length === 0 && <li className="text-muted">Sin movimientos.</li>}
          </ul>
        </section>
      </div>

      {!voided && user.role === "admin" && <VoidForm invoiceId={inv.id} />}
    </div>
  );
}
