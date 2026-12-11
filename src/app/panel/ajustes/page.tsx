import { asc } from "drizzle-orm";
import type { Metadata } from "next";
import { Suspense } from "react";
import { db, users } from "@/db";
import { requireUser } from "@/lib/auth";
import { getIvaRateBp, getSettings } from "@/lib/settings";
import { ROLE_LABELS, STORE_KEYS, type StoreDetails } from "./fields";
import { CreateUserForm, IvaForm, StoreForm, ToggleUser } from "./forms";

export const metadata: Metadata = { title: "Ajustes" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <Suspense fallback={<div className="skeleton h-96" />}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

async function SettingsContent() {
  const actor = await requireUser("admin");
  const [values, basisPoints, accounts] = await Promise.all([
    getSettings(),
    getIvaRateBp(),
    db
      .select({ id: users.id, name: users.name, email: users.email, role: users.role, active: users.active })
      .from(users)
      .orderBy(asc(users.name), asc(users.email)),
  ]);
  const storeDetails = Object.fromEntries(STORE_KEYS.map((key) => [key, values[key]])) as StoreDetails;

  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight">Ajustes</h1>
      <div className="mt-6 grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Datos del local</h2>
          <StoreForm values={storeDetails} />
        </section>
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold">IVA</h2>
          <IvaForm basisPoints={basisPoints} />
        </section>
      </div>

      <div className="mt-6 grid min-w-0 grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="mb-4 text-lg font-semibold">Usuarios</h2>
          <div className="relative max-w-full overflow-x-auto rounded-xl border border-border" tabIndex={0} role="region" aria-label="Cuentas del panel">
            <table className="w-full min-w-[460px] text-sm">
              <thead className="bg-surface-2 text-left text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th scope="col" className="px-3 py-2.5">Cuenta</th>
                  <th scope="col" className="px-3 py-2.5">Rol</th>
                  <th scope="col" className="px-3 py-2.5">Estado</th>
                  <th scope="col" className="px-3 py-2.5"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {accounts.map(({ id, name, email, role, active }) => (
                  <tr key={id}>
                    <th scope="row" className="px-3 py-3 text-left font-medium [overflow-wrap:anywhere]">
                      <span className="block">{name}</span>
                      <span className="block text-xs font-normal text-muted">{email}</span>
                    </th>
                    <td className="px-3 py-3">{ROLE_LABELS[role]}</td>
                    <td className="px-3 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${active ? "bg-brand/10 text-brand dark:text-brand-3" : "bg-surface-2 text-muted"}`}>
                        {active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      {id === actor.id ? <span className="text-xs text-muted">Tu cuenta</span> : <ToggleUser id={id} name={name} active={active} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Nuevo usuario</h2>
          <CreateUserForm />
        </section>
      </div>
    </>
  );
}
