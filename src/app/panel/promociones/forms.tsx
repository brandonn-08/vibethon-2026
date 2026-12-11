"use client";

import { useActionState, useRef, useState } from "react";
import { ProductImage } from "@/components/product-image";
import { savePromotion, togglePromotionActive, type PromotionState } from "./actions";
import { BADGE_MAX_LENGTH, fieldClass, IMAGE_MAX_BYTES, primaryClass, secondaryClass } from "./fields";

export type PromotionDraft = {
  title: string;
  description: string;
  badge: string;
  productId: string;
  startsAt: string;
  endsAt: string;
  active: boolean;
};

type ProductOption = { id: number; name: string; active: boolean };

const blankDraft: PromotionDraft = {
  title: "", description: "", badge: "", productId: "", startsAt: "", endsAt: "", active: true,
};

function Feedback({ state, success }: { state: PromotionState; success?: string }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{state.error}</p>;
  if (state.ok && success) return <p role="status" className="text-sm font-medium text-muted">{success}</p>;
  return null;
}

export function TogglePromotion({ id, title, active }: { id: number; title: string; active: boolean }) {
  const [state, action, pending] = useActionState<PromotionState, FormData>(() => togglePromotionActive(id), {});
  const label = active ? "Desactivar" : "Activar";

  return (
    <form action={action} className="grid gap-2">
      <button disabled={pending} className={secondaryClass} aria-label={`${label} ${title}`}>
        {pending ? "Actualizando…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function PromotionForm({
  id, initial, imageUrl, products,
}: {
  id: number | null;
  initial?: PromotionDraft;
  imageUrl?: string | null;
  products: ProductOption[];
}) {
  const [draft, setDraft] = useState(initial ?? blankDraft);
  const imageReference = useRef("");

  function change<K extends keyof PromotionDraft>(key: K, value: PromotionDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  const [state, action, pending] = useActionState<PromotionState, FormData>(async (prev, data) => {
    if (!draft.title.trim()) return { error: "Escribe el título de la promoción." };
    if (draft.startsAt && draft.endsAt && draft.startsAt > draft.endsAt) {
      return { error: "La fecha de fin debe ser igual o posterior a la fecha de inicio." };
    }

    const image = data.get("image");
    data.delete("image");
    if (image instanceof File && image.size > IMAGE_MAX_BYTES) {
      return { error: "La imagen debe pesar como máximo 4 MB." };
    }

    if (image instanceof File && image.size > 0 && !imageReference.current) {
      const upload = new FormData();
      upload.set("image", image);

      try {
        const response = await fetch("/panel/promociones/imagen", {
          method: "POST",
          headers: { "x-promotion-image": "1" },
          body: upload,
        });
        const result = await response.json() as { reference?: string; error?: string };
        if (!response.ok || !result.reference) return { error: result.error ?? "No se pudo subir la imagen." };
        imageReference.current = result.reference;
      } catch {
        return { error: "No se pudo subir la imagen. Selecciónala e intenta de nuevo." };
      }
    }

    if (imageReference.current) data.set("imageReference", imageReference.current);
    const result = await savePromotion(id, prev, data);
    if (result.ok) imageReference.current = "";
    return result;
  }, {});

  return (
    <form action={action} className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <fieldset disabled={pending} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Título
          <input name="title" required value={draft.title} onChange={(event) => change("title", event.target.value)} className={fieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Descripción
          <textarea name="description" rows={3} value={draft.description} onChange={(event) => change("description", event.target.value)} className={fieldClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          <label className="grid gap-1.5 text-sm font-medium">
            Etiqueta (opcional)
            <input name="badge" placeholder="2x1" maxLength={BADGE_MAX_LENGTH} value={draft.badge} onChange={(event) => change("badge", event.target.value)} className={fieldClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Producto relacionado (opcional)
            <select name="productId" value={draft.productId} onChange={(event) => change("productId", event.target.value)} className={fieldClass}>
              <option value="">Sin producto relacionado</option>
              {products.map(({ id, name, active }) => <option key={id} value={id}>{name}{active ? "" : " (inactivo)"}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          {imageUrl && (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
              <ProductImage src={imageUrl} alt={draft.title} sizes="64px" />
            </div>
          )}
          <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium">
            Imagen (máx. 4 MB)
            <input type="file" name="image" accept="image/*" onChange={() => { imageReference.current = ""; }} className={`${fieldClass} text-muted file:mr-3 file:font-medium file:text-brand`} />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Inicio (opcional)
            <input type="date" name="startsAt" value={draft.startsAt} onChange={(event) => change("startsAt", event.target.value)} className={fieldClass} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Fin (opcional)
            <input type="date" name="endsAt" value={draft.endsAt} min={draft.startsAt || undefined} onChange={(event) => change("endsAt", event.target.value)} className={fieldClass} />
          </label>
        </div>
        <p className="text-sm text-muted">Las fechas se aplican en hora de Ecuador continental e incluyen todo el día de fin.</p>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="active" checked={draft.active} onChange={(event) => change("active", event.target.checked)} className="size-4 accent-brand" />
          Activa
        </label>
        <Feedback state={state} success="Promoción guardada." />
        <button className={`justify-self-start ${primaryClass}`}>
          {pending ? "Guardando…" : id === null ? "Crear promoción" : "Guardar cambios"}
        </button>
      </fieldset>
    </form>
  );
}
