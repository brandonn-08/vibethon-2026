"use client";

import { useActionState } from "react";
import { removeRecipeItem, toggleProductActive, upsertRecipeItem, type CatalogState } from "./actions";
import { fieldClass, positiveInteger, primaryClass, secondaryClass } from "./fields";

type Supply = { id: number; name: string; unit: string };

export function Feedback({ state, success }: { state: CatalogState; success?: string }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-brand dark:text-brand-3">{state.error}</p>;
  if (state.ok && success) return <p role="status" className="text-sm font-medium text-muted">{success}</p>;
  return null;
}

export function ToggleProduct({ id, name, active }: { id: number; name: string; active: boolean }) {
  const [state, action, pending] = useActionState<CatalogState, FormData>(() => toggleProductActive(id), {});
  const label = active ? "Desactivar" : "Activar";
  return (
    <form action={action} className="grid gap-2">
      <button disabled={pending} className={secondaryClass} aria-label={`${label} ${name}`}>
        {pending ? "Actualizando…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function RecipeForm({ productId, supplies }: { productId: number; supplies: Supply[] }) {
  const [state, action, pending] = useActionState<CatalogState, FormData>((_prev, data) =>
    upsertRecipeItem(productId, positiveInteger(data.get("supplyId")), positiveInteger(data.get("quantity"))),
  {});

  if (supplies.length === 0) return <p className="text-sm text-muted">No hay insumos activos para agregar.</p>;

  return (
    <form action={action} className="grid gap-3">
      <fieldset disabled={pending} className="grid gap-3 sm:grid-cols-[1fr_8rem]">
        <label className="grid gap-1.5 text-sm font-medium">
          Insumo
          <select name="supplyId" defaultValue="" required className={fieldClass}>
            <option value="" disabled>Selecciona un insumo</option>
            {supplies.map(({ id, name, unit }) => <option key={id} value={id}>{name} ({unit})</option>)}
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Cantidad
          <input name="quantity" type="number" min={1} step={1} required className={fieldClass} />
        </label>
        <button className={`justify-self-start ${primaryClass}`}>
          {pending ? "Guardando…" : "Guardar insumo"}
        </button>
      </fieldset>
      <Feedback state={state} success="Receta actualizada." />
    </form>
  );
}

export function RemoveRecipeItem({
  productId,
  supplyId,
  name,
}: {
  productId: number;
  supplyId: number;
  name: string;
}) {
  const [state, action, pending] = useActionState<CatalogState, FormData>(
    () => removeRecipeItem(productId, supplyId),
    {},
  );
  return (
    <form action={action} className="grid justify-items-end gap-1">
      <button disabled={pending} aria-label={`Quitar ${name}`} className={`text-sm ${secondaryClass}`}>
        {pending ? "Quitando…" : "Quitar"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
