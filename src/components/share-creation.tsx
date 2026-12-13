"use client";

import { useEffect, useRef, useState } from "react";

const action = "inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface-2 px-3 py-2 text-sm font-semibold text-foreground hover:border-brand";

export function ShareCreation({ url, name }: { url: string; name: string }) {
  const [native, setNative] = useState<boolean | null>(null);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  const text = `Mira el helado que armé: ${name}`;

  useEffect(() => {
    const frame = requestAnimationFrame(() => setNative(typeof navigator.share === "function"));
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer.current);
    };
  }, []);

  async function share() {
    try {
      await navigator.share({ title: "Mi helado en La Rosinelda", text, url });
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setNative(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      window.clearTimeout(timer.current);
      setCopy("copied");
      timer.current = window.setTimeout(() => setCopy("idle"), 2000);
    } catch {
      window.clearTimeout(timer.current);
      setCopy("failed");
    }
  }

  return (
    <div className="mt-4">
      <div className="flex min-h-11 gap-2">
        {native === true && (
          <button type="button" className={action} onClick={share}>Compartir mi helado</button>
        )}
        {native === false && (
          <>
            <button type="button" className={action} onClick={copyLink} aria-live="polite">
              {copy === "copied" ? "¡Copiado!" : "Copiar enlace"}
            </button>
            <a className={action} href={`https://wa.me/?text=${encodeURIComponent(text + " " + url)}`} target="_blank" rel="noopener">
              WhatsApp
            </a>
          </>
        )}
      </div>
      {copy === "failed" && (
        <p role="status" className="mt-2 text-sm">
          Copia el enlace manualmente <span className="block select-all break-all">{url}</span>
        </p>
      )}
    </div>
  );
}
