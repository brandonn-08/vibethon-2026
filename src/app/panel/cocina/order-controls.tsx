"use client";

import { useActionState } from "react";
import type { KitchenStatus } from "@/db";
import { setKitchenStatus } from "./actions";

const controls: Record<KitchenStatus, { previous?: KitchenStatus; next?: KitchenStatus; label?: string }> = {
  en_preparacion: { next: "listo", label: "Listo →" },
  listo: { previous: "en_preparacion", next: "entregado", label: "Entregado ✓" },
  entregado: { previous: "listo" },
};

export function OrderControls({ saleId, status }: { saleId: number; status: KitchenStatus }) {
  const { previous, next, label } = controls[status];
  const [state, action, pending] = useActionState<{ error?: string }, FormData>(async (_prev, data) => {
    const target = data.get("status");
    if (!target || (target !== previous && target !== next)) return { error: "Selecciona el estado del pedido." };
    return setKitchenStatus(saleId, target);
  }, {});

  return (
    <form action={action} className="grid gap-2">
      <div className="flex flex-wrap gap-2">
        {next && (
          <button name="status" value={next} disabled={pending} className="min-h-11 flex-1 rounded-xl bg-brand px-4 py-2 font-semibold whitespace-nowrap text-white hover:brightness-110 disabled:opacity-60">
            {label}
          </button>
        )}
        {previous && (
          <button name="status" value={previous} disabled={pending} className="min-h-11 rounded-xl border border-border px-4 py-2 font-semibold whitespace-nowrap hover:bg-surface-2 disabled:opacity-60">
            ↺ Volver
          </button>
        )}
      </div>
      {state.error && <p role="alert" className="text-sm font-medium text-brand dark:text-brand-3">{state.error}</p>}
    </form>
  );
}
