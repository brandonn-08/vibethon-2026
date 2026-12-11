import { and, desc, eq, like, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { db, invoices } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatInvoiceNumber, formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Facturas" };

const METHOD_LABEL = { efectivo: "Efectivo", tarjeta: "Tarjeta", transferencia: "Transferencia" } as const;

export default async function InvoicesPage({ searchParams }: PageProps<"/panel/facturas">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const estado = sp.estado === "emitida" || sp.estado === "anulada" ? sp.estado : "";

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-3xl font-bold tracking-tight">Facturas</h1>
      <form className="mt-4 flex flex-wrap gap-2" role="search">
        <input
          name="q"
          defaultValue={q}
          placeholder="Buscar por N.º, cliente o identificación…"
          aria-label="Buscar facturas"
          className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-4 py-2.5 outline-none focus:border-brand"
        />
        <select name="estado" defaultValue={estado} aria-label="Estado" className="rounded-xl border border-border bg-surface px-3 py-2.5">
          <option value="">Todas</option>
          <option value="emitida">Emitidas</option>
          <option value="anulada">Anuladas</option>
        </select>
        <button className="rounded-xl bg-brand px-5 py-2.5 font-semibold text-white">Buscar</button>
      </form>
      <Suspense key={`${q}|${estado}`} fallback={<div className="skeleton mt-6 h-96" />}>
        <InvoiceTable q={q} estado={estado} />
      </Suspense>
    </div>
  );
}

async function InvoiceTable({ q, estado }: { q: string; estado: string }) {
  await requireUser();
  const filters = [];
  if (estado === "emitida" || estado === "anulada") filters.push(eq(invoices.status, estado));
  if (q) {
    const n = Number(q.replace(/^0*1-0*1-/, "").replace(/\D/g, ""));
    filters.push(
      or(
        like(invoices.customerName, `%${q}%`),
        like(invoices.customerIdNumber, `%${q}%`),
        Number.isInteger(n) && n > 0 ? eq(invoices.number, n) : sql`0`,
      ),
    );
  }
  const rows = await db
    .select()
    .from(invoices)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(desc(invoices.number))
    .limit(100);

  if (rows.length === 0) {
    return (
      <p className="mt-6 rounded-2xl bg-surface-2 p-10 text-center text-muted">
        {q || estado ? "No hay facturas con ese filtro." : "Aún no hay facturas. Se crean al cobrar una venta en el punto de venta."}
      </p>
    );
  }

  return (
    <div className="animate-fade-up mt-6 max-w-full overflow-x-auto rounded-2xl border border-border bg-surface" tabIndex={0} role="region" aria-label="Listado de facturas">
      <table className="w-full min-w-[720px] text-sm">
        <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="px-4 py-3">N.º</th>
            <th className="px-4 py-3">Fecha</th>
            <th className="px-4 py-3">Cliente</th>
            <th className="px-4 py-3">Pago</th>
            <th className="px-4 py-3 text-right">Total</th>
            <th className="px-4 py-3">Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((inv) => (
            <tr key={inv.id} className="transition hover:bg-surface-2">
              <td className="px-4 py-3 font-mono">
                <Link href={`/panel/facturas/${inv.id}`} className="inline-flex min-h-11 items-center text-brand hover:underline dark:text-brand-3">
                  {formatInvoiceNumber(inv.number)}
                </Link>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-muted">
                {inv.createdAt.toLocaleString("es-EC", { timeZone: "America/Guayaquil", dateStyle: "short", timeStyle: "short" })}
              </td>
              <td className="px-4 py-3">
                <span className="block font-medium">{inv.customerName}</span>
                <span className="text-xs text-muted">{inv.customerIdNumber}</span>
              </td>
              <td className="px-4 py-3">{METHOD_LABEL[inv.paymentMethod]}</td>
              <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatMoney(inv.totalCents)}</td>
              <td className="px-4 py-3">
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${inv.status === "emitida" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "bg-red-500/15 text-red-600"}`}>
                  {inv.status === "emitida" ? "Emitida" : "Anulada"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
