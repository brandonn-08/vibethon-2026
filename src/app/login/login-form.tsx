"use client";

import { useActionState, useRef } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  // Cuentas del seed, públicas a propósito para que el jurado pruebe la demo.
  const demo = [
    { label: "Administrador", email: "admin@rosinelda.ec", password: "Admin2026!" },
    { label: "Cajero", email: "cajero@rosinelda.ec", password: "Cajero2026!" },
  ];
  function fill(email: string, password: string) {
    if (emailRef.current) emailRef.current.value = email;
    if (passwordRef.current) passwordRef.current.value = password;
  }
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="text-sm font-medium">Correo</label>
        <input
          id="email"
          ref={emailRef}
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-brand"
        />
      </div>
      <div>
        <label htmlFor="password" className="text-sm font-medium">Contraseña</label>
        <input
          id="password"
          ref={passwordRef}
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full rounded-xl border border-border bg-background px-4 py-3 outline-none transition focus:border-brand"
        />
      </div>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-brand px-4 py-3 font-semibold text-white shadow-lg shadow-brand/30 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
      >
        {pending ? "Ingresando…" : "Ingresar"}
      </button>
      <div className="rounded-xl bg-surface-2 p-3 text-xs text-muted">
        <p className="font-semibold text-foreground">Cuentas de demostración · toca una para llenar</p>
        <div className="mt-2 grid gap-2">
          {demo.map((d) => (
            <button
              key={d.email}
              type="button"
              onClick={() => fill(d.email, d.password)}
              className="flex min-h-11 min-w-0 flex-col items-start rounded-lg border border-border bg-surface px-3 py-2 text-left transition hover:border-brand"
            >
              <span className="font-semibold text-foreground">{d.label}</span>
              <span className="max-w-full truncate">{d.email} · {d.password}</span>
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
