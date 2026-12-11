import { asc, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db, invoices, stockMovements, supplies, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatInvoiceNumber } from "@/lib/money";
import { formatQuantity, parseInteger } from "../quantity";

export const metadata: Metadata = { title: "Movimientos de inventario" };

const MOVEMENTS = {
  ingreso: { label: "Ingreso", color: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  venta: { label: "Venta", color: "bg-brand/10 text-brand dark:text-brand-3" },
  anulacion: { label: "Anulación", color: "bg-surface-2 text-muted" },
  ajuste: { label: "Ajuste", color: "bg-amber-500/15 text-amber-800 dark:text-amber-300" },
};

const dateFormat = new Intl.DateTimeFormat("es-EC", {
  timeZone: "America/Guayaquil",
  dateStyle: "short",
  timeStyle: "short",
});

export default function StockMovementPage({ searchParams }: PageProps<"/panel/inventario/movimientos">) {
  return (
    <div className="mx-auto max-w-6xl">
      <Link href="/panel/inventario" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline dark:text-brand-3">← Inventario</Link>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Movimientos de inventario</h1>
      <Suspense fallback={<div className="skeleton mt-5 h-72" />}>
        <StockHistory searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function StockHistory({ searchParams }: Pick<PageProps<"/panel/inventario/movimientos">, "searchParams">) {
  await requireUser();
  const requestedId = parseInteger((await searchParams).insumo);
  const supplyId = requestedId && requestedId > 0 ? requestedId : null;
  const [options, rows] = await Promise.all([
    db.select({ id: supplies.id, name: supplies.name }).from(supplies).orderBy(asc(supplies.name)),
    db
      .select({
        movement: stockMovements,
        supplyName: supplies.name,
        unit: supplies.unit,
        userName: users.name,
        invoice: { id: invoices.id, number: invoices.number },
      })
      .from(stockMovements)
      .innerJoin(supplies, eq(supplies.id, stockMovements.supplyId))
      .leftJoin(users, eq(users.id, stockMovements.userId))
      .leftJoin(invoices, eq(invoices.saleId, stockMovements.saleId))
      .where(supplyId ? eq(stockMovements.supplyId, supplyId) : undefined)
      .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
      .limit(200),
  ]);

  return (
    <>
      <form className="mt-5 flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Filtrar por insumo
          <select name="insumo" defaultValue={supplyId ?? ""} className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2.5">
            <option value="">Todos los insumos</option>
            {options.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
          </select>
        </label>
        <button className="min-h-11 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold hover:bg-surface-2">Filtrar</button>
      </form>

      {rows.length === 0 ? (
        <p className="mt-6 rounded-2xl bg-surface-2 p-8 text-center text-muted">No hay movimientos para mostrar.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-border bg-surface" tabIndex={0} role="region" aria-label="Historial de stock">
          <table className="w-full min-w-[920px] text-sm">
            <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-4 py-3">Fecha</th>
                <th scope="col" className="px-4 py-3">Insumo</th>
                <th scope="col" className="px-4 py-3">Tipo</th>
                <th scope="col" className="px-4 py-3">Cantidad</th>
                <th scope="col" className="px-4 py-3">Stock resultante</th>
                <th scope="col" className="px-4 py-3">Usuario</th>
                <th scope="col" className="px-4 py-3">Nota</th>
                <th scope="col" className="px-4 py-3">Factura</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ movement, supplyName, unit, userName, invoice }) => {
                const { label, color } = MOVEMENTS[movement.type];
                const quantityColor = movement.quantity > 0
                  ? "text-emerald-700 dark:text-emerald-400"
                  : movement.quantity < 0 ? "text-red-600 dark:text-red-400" : "text-muted";

                return (
                  <tr key={movement.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      <time dateTime={movement.createdAt.toISOString()}>{dateFormat.format(movement.createdAt)}</time>
                    </td>
                    <th scope="row" className="px-4 py-3 text-left font-medium">{supplyName}</th>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{label}</span>
                    </td>
                    <td className={`px-4 py-3 font-semibold whitespace-nowrap tabular-nums ${quantityColor}`}>
                      {movement.quantity > 0 ? "+" : ""}{formatQuantity(movement.quantity, unit)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap tabular-nums">{formatQuantity(movement.stockAfter, unit)}</td>
                    <td className="px-4 py-3">{userName ?? "—"}</td>
                    <td className="min-w-28 px-4 py-3 [overflow-wrap:anywhere] text-muted">{movement.note || "—"}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {invoice ? (
                        <Link href={`/panel/facturas/${invoice.id}`} className="inline-flex min-h-11 items-center font-mono text-brand underline dark:text-brand-3">
                          {formatInvoiceNumber(invoice.number)}
                        </Link>
                      ) : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
