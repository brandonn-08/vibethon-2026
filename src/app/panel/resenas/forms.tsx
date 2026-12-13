"use client";

import { useActionState, useEffect, useRef } from "react";
import { fieldClass, primaryClass, secondaryClass } from "../promociones/fields";
import { addReview, toggleReviewActive, type ReviewState } from "./actions";

function Feedback({ state, success }: { state: ReviewState; success?: string }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{state.error}</p>;
  if (state.ok && success) return <p role="status" className="text-sm font-medium text-muted">{success}</p>;
  return null;
}

export function ToggleReview({ id, author, active }: { id: number; author: string; active: boolean }) {
  const [state, action, pending] = useActionState<ReviewState, FormData>(() => toggleReviewActive(id), {});
  const label = active ? "Ocultar" : "Mostrar";
  return (
    <form action={action} className="grid gap-2">
      <button disabled={pending} className={secondaryClass} aria-label={`${label} la reseña de ${author}`}>
        {pending ? "Actualizando…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function ReviewForm() {
  const [state, action, pending] = useActionState<ReviewState, FormData>(addReview, {});
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-2">
      <h2 className="text-lg font-semibold sm:col-span-2">Agregar reseña</h2>
      <p className="-mt-2 text-sm text-muted sm:col-span-2">
        Copia solo reseñas reales del perfil de Google Maps del local, con las estrellas que puso el cliente. Sin nombres reales: el autor queda como «Cliente de Google».
      </p>
      <label className="grid gap-1.5 text-sm font-medium">
        Autor (anónimo)
        <input name="author" maxLength={40} placeholder="Cliente de Google" className={fieldClass} />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Estrellas
        <select name="stars" defaultValue="5" className={fieldClass}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>{"★".repeat(n)} ({n})</option>
          ))}
        </select>
      </label>
      <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
        Texto de la reseña
        <textarea name="text" required maxLength={400} rows={3} className={fieldClass} />
      </label>
      <label className="grid gap-1.5 text-sm font-medium">
        Fecha (opcional)
        <input name="whenLabel" maxLength={30} placeholder="hace 2 semanas" className={fieldClass} />
      </label>
      <div className="flex flex-wrap items-end gap-3">
        <button disabled={pending} className={primaryClass}>{pending ? "Guardando…" : "Guardar reseña"}</button>
        <Feedback state={state} success="Reseña agregada al sitio." />
      </div>
    </form>
  );
}
