"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";

const NAV = [
  { href: "#menu", kicker: "Copas, helados y café", label: "Menú" },
  { href: "#promociones", kicker: "Ofertas de la semana", label: "Promos" },
  { href: "#arma-tu-helado", kicker: "Elige envase, sabores y toppings", label: "Arma tu helado" },
  { href: "#nosotros", kicker: "Desde 1988 en Ibarra", label: "Nosotros" },
  { href: "#contacto", kicker: "Visítanos o escríbenos", label: "Contacto" },
];

/** Encabezado del sitio público: logo como bandera colgante y menú móvil animado. */
export function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled ? "bg-background/85 shadow-[0_8px_30px_-12px_rgba(92,48,13,.25)] backdrop-blur-md" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-start justify-between px-4 md:h-20 md:px-6">
          {/* Bandera con el logo */}
          <Link
            href="/"
            aria-label="Rosinelda, inicio"
            className={`flag-tab relative z-10 grid origin-top place-items-center bg-brand-2 px-2.5 pt-2 pb-5 shadow-xl transition-all duration-300 hover:pt-3 md:px-3 md:pb-7 ${
              scrolled ? "scale-[.82]" : ""
            }`}
          >
            <span className="grid size-16 place-items-center rounded-full bg-white p-1 ring-2 ring-brand-3/80 md:size-[88px]">
              <Image src="/logo-rosinelda.svg" alt="Rosinelda" width={88} height={88} priority unoptimized className="size-full" />
            </span>
          </Link>

          <nav className="hidden items-center gap-1 self-center lg:flex" aria-label="Secciones">
            {NAV.map((n) => (
              <a
                key={n.href}
                href={n.href}
                className="group rounded-2xl px-4 py-1.5 text-center transition hover:bg-brand/10"
              >
                <span className="block text-[10px] font-medium tracking-wide text-muted uppercase">{n.kicker}</span>
                <span className="block font-display text-lg leading-tight text-brand-2 transition group-hover:text-brand dark:text-foreground">
                  {n.label}
                </span>
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 self-center">
            <ThemeToggle className="size-11!" />
            <Link
              href="/login"
              className="hidden min-h-11 items-center rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:brightness-110 sm:inline-flex"
            >
              Ingresar
            </Link>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid size-11 place-items-center rounded-full bg-brand text-white shadow-lg lg:hidden"
              aria-label="Abrir menú"
              aria-expanded={open}
              aria-controls="menu-movil"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
                <path d="M4 7h16M4 12h16M4 17h10" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil: panel magenta que entra desde la derecha */}
      <div
        id="menu-movil"
        className={`fixed inset-0 z-50 lg:hidden ${open ? "" : "pointer-events-none"}`}
        aria-hidden={!open}
      >
        <div
          className={`absolute inset-0 bg-brand-2/50 backdrop-blur-sm transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          className={`absolute inset-y-0 right-0 flex w-[min(88vw,380px)] flex-col overflow-x-hidden overflow-y-auto overscroll-contain rounded-l-[2.5rem] bg-brand-2 p-8 text-white shadow-2xl transition-transform duration-500 ease-[cubic-bezier(.22,1.2,.36,1)] ${
            open ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="grid size-11 shrink-0 place-items-center self-end rounded-full bg-white/15 transition hover:bg-white/25"
            aria-label="Cerrar menú"
            tabIndex={open ? 0 : -1}
          >
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
              <path d="M6 6l12 12M18 6L6 18" strokeLinecap="round" />
            </svg>
          </button>
          <nav className="mt-6 flex flex-col gap-2" aria-label="Secciones">
            {NAV.map((n, i) => (
              <a
                key={n.href}
                href={n.href}
                tabIndex={open ? 0 : -1}
                onClick={() => setOpen(false)}
                className={`rounded-2xl px-3 py-2 transition-all duration-500 hover:bg-white/10 ${
                  open ? "translate-x-0 opacity-100" : "translate-x-10 opacity-0"
                }`}
                style={{ transitionDelay: open ? `${150 + i * 70}ms` : "0ms" }}
              >
                <span className="block text-xs text-white/70 uppercase">{n.kicker}</span>
                <span className="block font-display text-4xl">{n.label}</span>
              </a>
            ))}
          </nav>
          <Link
            href="/login"
            tabIndex={open ? 0 : -1}
            className="mt-auto inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-brand py-3 text-center font-bold text-white shadow-lg"
          >
            Ingresar al sistema
          </Link>
          <Image
            src="/hero/fresa.webp"
            alt=""
            width={120}
            height={156}
            style={{ height: "auto" }}
            className="pointer-events-none absolute bottom-24 -left-8 w-24 rotate-12 opacity-90"
          />
        </div>
      </div>
    </>
  );
}
