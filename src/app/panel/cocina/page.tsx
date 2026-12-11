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
  const byStage = Map.groupBy(orders, ({ status }) => status);
  const now = new Date().getTime();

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
                  {column.map(({ id, date, invoiceNumber }) => (
                    <li key={id} className="grid gap-3 rounded-xl border border-border bg-surface p-3">
                      <div>
                        <h3 className="font-mono text-sm font-semibold break-words">{formatInvoiceNumber(invoiceNumber)}</h3>
                        <p className="mt-1 text-xs text-muted tabular-nums">
                          <time dateTime={date.toISOString()}>{paymentTime.format(date)}</time>
                          {" · "}{Math.max(0, Math.floor((now - date.getTime()) / 60_000))} min
                        </p>
                      </div>
                      <ul className="grid gap-1 border-t border-border pt-2 text-sm">
                        {itemsByOrder.get(id)?.map((item) => (
                          <li key={item.id} className="break-words"><span className="font-semibold">{item.quantity} ×</span> {item.name}</li>
                        ))}
                      </ul>
                      <OrderControls saleId={id} status={status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
