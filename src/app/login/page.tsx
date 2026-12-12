import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";
import { getCurrentUser } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <main className="relative grid flex-1 place-items-center overflow-hidden px-4 py-12">
      {/* Fondo decorativo */}
      <div aria-hidden className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-brand/20 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-brand-3/40 blur-3xl" />
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <div className="absolute top-4 right-4 z-10">
        <ThemeToggle className="size-11!" />
      </div>

      <div className="animate-fade-up relative w-full max-w-sm min-w-0 rounded-3xl border border-border bg-surface p-8 shadow-xl shadow-brand/10">
        <div className="flex flex-col items-center text-center">
          <Logo size={120} priority />
          <h1 className="mt-4 text-2xl font-bold">Bienvenido</h1>
          <p className="mt-1 text-sm text-muted">Ingresa al sistema de gestión de Rosinelda</p>
        </div>
        <LoginForm />
        <Link href="/" className="mt-4 flex min-h-11 items-center justify-center text-center text-sm text-brand hover:underline dark:text-brand-3">
          ← Volver al sitio
        </Link>
      </div>
    </main>
  );
}

/** Si ya hay sesión (p. ej. al volver atrás), no muestres el login otra vez. */
async function RedirectIfSignedIn() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/panel" : "/panel/pos");
  return null;
}
