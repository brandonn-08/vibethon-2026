"use client";

import { useActionState, useState } from "react";
import { createUser, saveIva, saveStoreDetails, toggleUserActive, type SettingsState } from "./actions";
import { fieldClass, primaryClass, STORE_FIELDS, STORE_KEYS, type StoreDetails } from "./fields";

function Feedback({ state, success }: { state: SettingsState; success?: string }) {
  if (state.error) return <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">{state.error}</p>;
  if (state.ok && success) return <p role="status" className="text-sm font-medium text-muted">{success}</p>;
  return null;
}

export function IvaForm({ basisPoints }: { basisPoints: number }) {
  const [value, setValue] = useState(String(basisPoints / 100));
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveIva, {});

  return (
    <form action={action} className="mt-4">
      <fieldset disabled={pending} className="grid gap-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Porcentaje de IVA
          <span className="relative">
            <input
              type="text"
              name="iva"
              inputMode="decimal"
              required
              value={value}
              onChange={(event) => setValue(event.target.value)}
              className={`${fieldClass} pr-10`}
            />
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted">%</span>
          </span>
        </label>
        <Feedback state={state} success="IVA guardado." />
        <button className={`justify-self-start ${primaryClass}`}>{pending ? "Guardando…" : "Guardar IVA"}</button>
      </fieldset>
    </form>
  );
}

export function StoreForm({ values }: { values: StoreDetails }) {
  const [draft, setDraft] = useState(values);
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveStoreDetails, {});

  return (
    <form action={action} className="mt-4">
      <fieldset disabled={pending} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          {STORE_KEYS.map((key) => {
            const { label, type } = STORE_FIELDS[key];
            return (
              <label key={key} className={`grid min-w-0 gap-1.5 text-sm font-medium ${key === "store_address" ? "sm:col-span-2" : ""}`}>
                {label}
                <input
                  name={key}
                  type={type}
                  value={draft[key]}
                  required={key === "store_name" || key === "store_since"}
                  onChange={(event) => setDraft((prev) => ({ ...prev, [key]: event.target.value }))}
                  className={fieldClass}
                />
              </label>
            );
          })}
        </div>
        <Feedback state={state} success="Datos del local guardados." />
        <button className={`justify-self-start ${primaryClass}`}>{pending ? "Guardando…" : "Guardar datos"}</button>
      </fieldset>
    </form>
  );
}

export function CreateUserForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("cajero");

  const [state, action, pending] = useActionState<SettingsState, FormData>(async (prev, data) => {
    const result = await createUser(prev, data);
    if (result.ok) {
      setName("");
      setEmail("");
      setRole("cajero");
    }
    return result;
  }, {});

  return (
    <form action={action} className="mt-4">
      <fieldset disabled={pending} className="grid gap-3">
        <label className="grid gap-1.5 text-sm font-medium">
          Nombre
          <input name="name" required autoComplete="off" value={name} onChange={(event) => setName(event.target.value)} className={fieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Correo
          <input name="email" type="email" required autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} className={fieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Rol
          <select name="role" value={role} onChange={(event) => setRole(event.target.value)} className={fieldClass}>
            <option value="cajero">Cajero</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Contraseña (mínimo 8 caracteres)
          <input name="password" type="password" autoComplete="new-password" required minLength={8} className={fieldClass} />
        </label>
        <Feedback state={state} success="Usuario creado." />
        <button className={`justify-self-start ${primaryClass}`}>{pending ? "Creando…" : "Crear usuario"}</button>
      </fieldset>
    </form>
  );
}

export function ToggleUser({ id, name, active }: { id: number; name: string; active: boolean }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(() => toggleUserActive(id), {});
  const label = active ? "Desactivar" : "Activar";

  return (
    <form action={action} className="grid justify-items-start gap-2">
      <button
        disabled={pending}
        aria-label={`${label} ${name}`}
        className="min-h-11 rounded-xl border border-border bg-surface px-3 py-2 font-medium hover:bg-surface-2 disabled:opacity-60"
      >
        {pending ? "Actualizando…" : label}
      </button>
      <Feedback state={state} />
    </form>
  );
}
