import { and, asc, desc, eq, gte, inArray, type SQL } from "drizzle-orm";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { db, invoices, saleItems, sales } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatInvoiceNumber } from "@/lib/money";
import { startOfDayEc } from "@/lib/reports";
import { AutoRefresh } from "./auto-refresh";
import { OrderControls } from "./order-controls";

export const metadata: Metadata = { title: "Cocina" };

const stages = [
  { status: "en_preparacion", label: "En preparación", color: "border-t-brand" },
  { status: "listo", label: "Listo", color: "border-t-brand-3" },
  { status: "entregado", label: "Entregado", color: "border-t-brand-2" },
] as const;

const paymentTime = new Intl.DateTimeFormat("es-EC", { timeZone: "America/Guayaquil", timeStyle: "short" });

export default function KitchenPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <h1 className="text-3xl font-bold tracking-tight">Cocina</h1>
      <Suspense fallback={<div className="skeleton mt-6 h-64" />}>
        <KitchenBoard />
      </Suspense>
    </div>
  );
}

function ordersMatching(filter: SQL | undefined) {
  return db
    .select({
      id: sales.id,
      creationCode: sales.creationCode,
      status: sales.kitchenStatus,
      paidAt: sales.paidAt,
      invoiceNumber: invoices.number,
      issuedAt: invoices.createdAt,
    })
    .from(sales)
    .innerJoin(invoices, eq(invoices.saleId, sales.id))
    .where(and(eq(sales.status, "pagada"), filter));
}

async function KitchenBoard() {
  await requireUser();
  await connection();
  const [open, completed] = await Promise.all([
    ordersMatching(inArray(sales.kitchenStatus, ["en_preparacion", "listo"])),
    ordersMatching(and(eq(sales.kitchenStatus, "entregado"), gte(sales.kitchenUpdatedAt, startOfDayEc())))
      .orderBy(desc(sales.kitchenUpdatedAt), desc(sales.id))
      .limit(20),
  ]);

  const orders = [...open, ...completed]
    .map((order) => ({ ...order, date: order.paidAt ?? order.issuedAt }))
    .sort((a, b) => a.date.getTime() - b.date.getTime() || a.id - b.id);
  const items = orders.length
    ? await db.select({
        id: saleItems.id, saleId: saleItems.saleId, quantity: saleItems.quantity, name: saleItems.productName,
      }).from(saleItems).where(inArray(saleItems.saleId, orders.map(({ id }) => id))).orderBy(asc(saleItems.id))
    : [];
  const itemsByOrder = Map.groupBy(items, ({ saleId }) => saleId);
  const today = startOfDayEc();
  const previous = orders.filter(o => o.status !== "entregado" && o.date < today);
  const byStage = Map.groupBy(orders.filter(o => o.status === "entregado" || o.date >= today), o => o.status);
  const now = new Date().getTime();

  function renderOrder({ id, date, invoiceNumber, creationCode, status }: typeof orders[number]) {
    if (!status) return null;
    const minutes = Math.max(0, Math.floor((now - date.getTime()) / 60_000));
    const priority = minutes > 10 ? "🔴 Prioritario" : minutes > 5 ? "🟡 Demorado" : "🟢 A tiempo";
    return (
      <li key={id} className="grid gap-3 rounded-xl border border-border bg-surface p-3">
        <div>
          <h3 className="font-mono text-sm font-semibold break-words">{formatInvoiceNumber(invoiceNumber)}</h3>
          {creationCode && <p className="mt-1 text-sm font-bold">🎟️ {creationCode}</p>}
          <time className="text-xs text-muted" dateTime={date.toISOString()}>
            {date < today && date.toLocaleDateString("es-EC", { timeZone: "America/Guayaquil" }) + " · "}
            {paymentTime.format(date)}
          </time>
          {status !== "entregado" && <p className="mt-2 w-fit rounded-full bg-surface-2 px-3 py-1 text-xs font-bold tabular-nums">
            {priority} · {minutes} min
          </p>}
          {date < today && status !== "entregado" && <p className="mt-1 text-sm">{status === "listo" ? "Listo" : "En preparación"}</p>}
        </div>
        <ul className="grid gap-1 border-t border-border pt-2 text-sm">
          {itemsByOrder.get(id)?.map(item => (
            <li key={item.id} className="break-words"><span className="font-semibold">{item.quantity} ×</span> {item.name}</li>
          ))}
        </ul>
        <OrderControls saleId={id} status={status} />
      </li>
    );
  }

  return (
    <>
      <AutoRefresh />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {stages.map(({ status, label, color }) => {
          const column = byStage.get(status) ?? [];
          return (
            <section key={status} className={`min-w-0 rounded-2xl border border-t-4 border-border bg-surface-2 p-3 sm:p-4 ${color}`}>
              <h2 className="flex items-start justify-between gap-2 text-lg font-semibold">
                {label}
                <span className="rounded-full bg-surface px-2.5 py-1 text-xs text-muted tabular-nums">{column.length}</span>
              </h2>
              {column.length === 0 ? (
                <p className="mt-3 rounded-xl bg-surface p-4 text-sm text-muted">Sin pedidos.</p>
              ) : (
                <ul className="mt-3 grid gap-3">
                  {column.map(renderOrder)}
                </ul>
              )}
            </section>
          );
        })}
      </div>
      {previous.length > 0 && (
        <details className="mt-5 rounded-2xl border border-border bg-surface-2 p-4">
          <summary className="cursor-pointer py-3 font-semibold">Pendientes de días anteriores ({previous.length})</summary>
          <ul className="mt-2 grid gap-3 md:grid-cols-3">{previous.map(renderOrder)}</ul>
        </details>
      )}
    </>
  );
}
