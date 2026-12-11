"use client";

import { useActionState, useEffect, useState } from "react";
import { voidInvoiceAction, type VoidState } from "../actions";

export function PrintButton({ auto }: { auto?: boolean }) {
  useEffect(() => {
    if (auto) {
      const t = setTimeout(() => window.print(), 400);
      return () => clearTimeout(t);
    }
  }, [auto]);
  return (
    <button type="button" onClick={() => window.print()} className="min-h-11 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white shadow-md shadow-brand/30">
      🖨️ Imprimir
    </button>
  );
}

export function VoidForm({ invoiceId }: { invoiceId: number }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<VoidState, FormData>(voidInvoiceAction.bind(null, invoiceId), {});

  if (!open) {
    return (
      <div className="no-print mt-6 text-right">
        <button type="button" onClick={() => setOpen(true)} className="min-h-11 rounded-xl border border-red-500/40 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-500/10 dark:text-red-400">
          Anular factura
        </button>
      </div>
    );
  }
  return (
    <form action={action} className="no-print animate-fade-up mt-6 rounded-2xl border border-red-500/30 bg-red-500/5 p-5">
      <h2 className="font-semibold text-red-600">Anular factura</h2>
      <p className="mt-1 text-sm text-muted">La venta quedará anulada y los insumos de su receta volverán al inventario. El número de factura no se reutiliza.</p>
      <label htmlFor="reason" className="mt-3 block text-sm font-medium">Motivo</label>
      <textarea id="reason" name="reason" required minLength={5} rows={2} placeholder="Ej. El cliente devolvió el pedido" className="mt-1 w-full rounded-xl border border-border bg-surface p-3 outline-none focus:border-red-500" />
      {state.error && <p role="alert" className="mt-2 text-sm text-red-600">{state.error}</p>}
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => setOpen(false)} className="min-h-11 rounded-xl px-4 py-2 text-sm text-muted">Cancelar</button>
        <button type="submit" disabled={pending} className="min-h-11 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
          {pending ? "Anulando…" : "Confirmar anulación"}
        </button>
      </div>
    </form>
  );
}
