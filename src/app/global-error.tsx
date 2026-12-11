"use client";

import Link from "next/link";
import { useEffect } from "react";
import "./globals.css";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="es">
      <body className="grid min-h-dvh place-items-center bg-background p-4 text-foreground" style={{ fontFamily: "system-ui, sans-serif" }}>
        <title>Error · La Rosinelda</title>
        <main className="w-full max-w-lg rounded-3xl border border-border bg-surface-2 p-6 text-center sm:p-8">
          <h1 className="text-2xl font-bold">No pudimos cargar esta sección</h1>
          <p className="mt-2 text-muted">Intenta cargar La Rosinelda de nuevo.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => retry()} className="min-h-11 rounded-xl bg-brand px-5 py-2 font-semibold text-white">
              Reintentar
            </button>
            <Link href="/" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 py-2 font-semibold text-foreground">
              Ir al inicio
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
