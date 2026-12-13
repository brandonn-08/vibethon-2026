"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import type { SessionUser } from "@/lib/auth";
import { logout } from "../login/actions";

type NavItem = { href: string; label: string; icon: string; adminOnly?: boolean };

export const NAV: NavItem[] = [
  { href: "/panel", label: "Panel de gestión", icon: "M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z" },
  { href: "/panel/pos", label: "Punto de venta", icon: "M3 3h2l.4 2M7 13h10l4-8H5.4M7 13 5.4 5M7 13l-2.3 2.3c-.6.6-.2 1.7.7 1.7H17m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-8 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0z" },
  { href: "/panel/cocina", label: "Cocina", icon: "M3 16h18M5 16v-2a7 7 0 0 1 14 0v2M12 5V3M5 20h14" },
  { href: "/panel/facturas", label: "Facturas", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.6a1 1 0 0 1 .7.3l5.4 5.4a1 1 0 0 1 .3.7V19a2 2 0 0 1-2 2z" },
  { href: "/panel/inventario", label: "Inventario", icon: "M20 7 12 3 4 7m16 0-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" },
  { href: "/panel/catalogo", label: "Catálogo", icon: "M4 6h16M4 10h16M4 14h16M4 18h16", adminOnly: true },
  { href: "/panel/promociones", label: "Promociones", icon: "M7 7h.01M7 3h5c.5 0 1 .2 1.4.6l7 7a2 2 0 0 1 0 2.8l-7 7a2 2 0 0 1-2.8 0l-7-7A2 2 0 0 1 3 12V7a4 4 0 0 1 4-4z", adminOnly: true },
  { href: "/panel/resenas", label: "Reseñas", icon: "M11.5 3.6a.6.6 0 0 1 1 0l2.3 4.7 5.2.8c.5 0 .7.7.3 1l-3.8 3.7.9 5.2c.1.5-.4.9-.9.6L12 17.2l-4.6 2.4c-.5.3-1-.1-.9-.6l.9-5.2-3.8-3.7c-.4-.3-.2-1 .3-1l5.2-.8z", adminOnly: true },
  { href: "/panel/ajustes", label: "Ajustes", icon: "M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.5 1.8 3 0 3.5a1.7 1.7 0 0 0-1 2.5c.9 1.6-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.8-2.4-2.4a1.7 1.7 0 0 0-1-2.5c-1.8-.5-1.8-3 0-3.5a1.7 1.7 0 0 0 1-2.5c-.9-1.6.9-3.3 2.4-2.4 1 .6 2.3.1 2.6-1.1zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z", adminOnly: true },
];

function Icon({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

export function Sidebar({ user }: { user: SessionUser }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.adminOnly || user.role === "admin");

  const isActive = (href: string) => (href === "/panel" ? pathname === href : pathname.startsWith(href));

  return (
    <>
      {/* Barra superior (celular / tablet) */}
      <header className="no-print fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
          className="grid size-11 place-items-center rounded-xl border border-border"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <Link href="/panel" className="flex min-h-11 items-center gap-2 text-lg font-extrabold text-brand-2 dark:text-foreground">
          <Logo size={40} /> Rosinelda
        </Link>
        <ThemeToggle className="size-11!" />
      </header>

      {/* Fondo oscuro del cajón */}
      <div
        aria-hidden
        onClick={() => setOpen(false)}
        className={`no-print fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />

      {/* Menú lateral animado */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-border bg-surface transition-transform duration-300 ease-out lg:sticky lg:top-0 lg:z-0 lg:h-dvh lg:w-64 lg:translate-x-0 ${open ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between gap-2 p-4">
          <Link href="/panel" className="flex items-center gap-3">
            <Logo size={52} />
            <span className="leading-tight">
              <span className="block text-xl font-extrabold text-brand-2 dark:text-foreground">Rosinelda</span>
              <span className="block text-xs text-muted">Sistema de gestión</span>
            </span>
          </Link>
          <button type="button" onClick={() => setOpen(false)} aria-label="Cerrar menú" className="grid size-11 shrink-0 place-items-center rounded-lg text-muted lg:hidden">
            ✕
          </button>
        </div>

        <nav className="mt-2 flex-1 space-y-1 overflow-y-auto px-3" aria-label="Secciones del panel">
          {items.map((item, i) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                onClick={() => setOpen(false)}
                style={{ animationDelay: `${i * 40}ms` }}
                className={`group relative flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${open ? "animate-fade-up" : ""} ${
                  active
                    ? "bg-brand text-white shadow-md shadow-brand/30"
                    : "text-foreground/80 hover:translate-x-1 hover:bg-surface-2 hover:text-brand"
                }`}
              >
                <Icon d={item.icon} />
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/"
            target="_blank"
            className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/80 transition-all hover:translate-x-1 hover:bg-surface-2 hover:text-brand"
          >
            <Icon d="M10 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4M14 4h6m0 0v6m0-6L10 14" />
            Ver sitio público
          </Link>
        </nav>

        <div className="border-t border-border p-4">
          <div className="flex items-center gap-3">
            <div className="grid size-10 place-items-center rounded-full bg-brand-3 font-bold text-brand-2">
              {user.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="text-xs text-muted capitalize">{user.role === "admin" ? "Administrador" : "Cajero"}</p>
            </div>
            <span className="hidden lg:block">
              <ThemeToggle className="size-11!" />
            </span>
          </div>
          <form action={logout} className="mt-3">
            <button type="submit" className="min-h-11 w-full rounded-xl border border-border px-3 py-2 text-sm font-medium text-muted transition hover:border-brand hover:text-brand">
              Cerrar sesión
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}
