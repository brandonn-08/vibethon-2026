"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function PanelError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section aria-labelledby="section-error" className="mx-auto my-auto w-full max-w-lg px-4 py-12 text-center">
      <div className="rounded-3xl border border-border bg-surface-2 p-6 sm:p-8">
        <h1 id="section-error" className="text-2xl font-bold text-foreground">No pudimos cargar esta sección</h1>
        <p className="mt-2 text-muted">Intenta cargarla de nuevo o vuelve al panel de gestión.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={() => retry()} className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-white">
            Reintentar
          </button>
          <Link href="/panel" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 py-2 font-semibold text-foreground">
            Volver al panel
          </Link>
        </div>
      </div>
    </section>
  );
}
