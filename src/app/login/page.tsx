import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <main className="relative grid flex-1 place-items-center overflow-hidden px-4 py-12">
      {/* Fondo decorativo */}
      <div aria-hidden className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-brand/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-brand-3/40 blur-3xl" />
      <ThemeToggle className="absolute top-4 right-4 size-11!" />

      <div className="animate-fade-up relative w-full max-w-sm rounded-3xl border border-border bg-surface p-8 shadow-xl shadow-brand/10">
        <div className="flex flex-col items-center text-center">
          <Logo size={120} priority />
          <h1 className="mt-4 text-2xl font-bold">Bienvenido</h1>
          <p className="mt-1 text-sm text-muted">Ingresa al sistema de gestión de Rosinelda</p>
        </div>
        <LoginForm />
        <div className="mt-6 rounded-xl bg-surface-2 p-3 text-xs text-muted">
          <p className="font-semibold text-foreground">Cuentas de demostración</p>
          <p className="mt-1">Admin: admin@rosinelda.ec · Admin2026!</p>
          <p>Cajero: cajero@rosinelda.ec · Cajero2026!</p>
        </div>
        <Link href="/" className="mt-4 flex min-h-11 items-center justify-center text-center text-sm text-brand hover:underline dark:text-brand-3">
          ← Volver al sitio
        </Link>
      </div>
    </main>
  );
}
