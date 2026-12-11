"use client";

import { useActionState, useState } from "react";
import { addStockEntry, adjustStock, saveSupply, type InventoryState } from "./actions";

const fieldClass =
  "min-h-11 w-full min-w-0 rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-brand";
const buttonClass =
  "min-h-11 justify-self-start rounded-xl bg-brand px-4 py-2.5 font-semibold text-white hover:brightness-110 disabled:opacity-60";

type SupplyOption = { id: number; name: string; unit: string };
type EditableSupply = SupplyOption & { minStock: number };

function Feedback({ state, success }: { state: InventoryState; success: string }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm font-medium text-muted">{success}</p>;
  return null;
}

export function MovementForm({ supplies, type }: { supplies: SupplyOption[]; type: "ingreso" | "ajuste" }) {
  const [selected, setSelected] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  const isAdjustment = type === "ajuste";
  const [state, action, pending] = useActionState<InventoryState, FormData>(async (prev, data) => {
    const result = await (isAdjustment ? adjustStock : addStockEntry)(prev, data);
    if (result.ok) {
      setQuantity("");
      setNote("");
    }
    return result;
  }, {});

  if (supplies.length === 0) return <p className="mt-3 text-sm text-muted">Crea un insumo para registrar movimientos.</p>;

  return (
    <form action={action} className="mt-4">
      <fieldset disabled={pending} className="grid gap-3">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_8rem]">
          <label className="grid gap-1.5 text-sm font-medium">
            Insumo
            <select name="supplyId" required value={selected} onChange={(event) => setSelected(event.target.value)} className={fieldClass}>
              <option value="" disabled>Selecciona un insumo</option>
              {supplies.map(({ id, name, unit }) => <option key={id} value={id}>{name} ({unit})</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Cantidad
            <input
              type={isAdjustment ? "text" : "number"}
              name="quantity"
              min={isAdjustment ? undefined : 1}
              step={isAdjustment ? undefined : 1}
              placeholder={isAdjustment ? "-50 o +50" : undefined}
              required
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className={fieldClass}
            />
          </label>
        </div>
        <label className="grid gap-1.5 text-sm font-medium">
          {isAdjustment ? "Motivo del ajuste" : "Nota (opcional)"}
          <input name="note" required={isAdjustment} value={note} onChange={(event) => setNote(event.target.value)} className={fieldClass} />
        </label>
        <Feedback state={state} success={isAdjustment ? "Ajuste registrado." : "Ingreso registrado."} />
        <button className={buttonClass}>
          {pending ? "Guardando…" : isAdjustment ? "Registrar ajuste" : "Registrar ingreso"}
        </button>
      </fieldset>
    </form>
  );
}

export function SupplyForm({ supply, units }: { supply?: EditableSupply; units: readonly string[] }) {
  const [name, setName] = useState(supply?.name ?? "");
  const [unit, setUnit] = useState(supply?.unit ?? "");
  const [minimum, setMinimum] = useState(String(supply?.minStock ?? 0));
  const [state, action, pending] = useActionState<InventoryState, FormData>(saveSupply.bind(null, supply?.id ?? null), {});

  return (
    <form action={action} className="rounded-2xl border border-border bg-surface p-5">
      <fieldset disabled={pending} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Nombre
          <input name="name" required value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Unidad
            <select name="unit" required value={unit} onChange={(event) => setUnit(event.target.value)} className={fieldClass}>
              <option value="" disabled>Selecciona una unidad</option>
              {units.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Stock mínimo
            <input type="number" name="minStock" min={0} step={1} required value={minimum} onChange={(event) => setMinimum(event.target.value)} className={fieldClass} />
          </label>
        </div>
        {supply && <p className="text-sm text-muted">Si cambias la unidad, se conservan las cantidades registradas.</p>}
        <Feedback state={state} success="Insumo actualizado." />
        <button className={buttonClass}>
          {pending ? "Guardando…" : supply ? "Guardar cambios" : "Crear insumo"}
        </button>
      </fieldset>
    </form>
  );
}
