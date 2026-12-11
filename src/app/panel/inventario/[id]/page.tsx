import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db, supplies, SUPPLY_UNITS } from "@/db";
import { requireUser } from "@/lib/auth";
import { SupplyForm } from "../forms";
import { parseInteger } from "../quantity";

export const metadata: Metadata = { title: "Insumo" };

export default function SupplyPage({ params }: PageProps<"/panel/inventario/[id]">) {
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/panel/inventario" className="text-sm font-medium text-brand hover:underline">← Inventario</Link>
      <Suspense fallback={<div className="skeleton mt-5 h-64" />}>
        <SupplyEditor params={params} />
      </Suspense>
    </div>
  );
}

async function SupplyEditor({ params }: Pick<PageProps<"/panel/inventario/[id]">, "params">) {
  await requireUser("admin");
  const { id } = await params;
  let supply;

  if (id !== "nuevo") {
    const supplyId = parseInteger(id);
    if (!supplyId || supplyId < 1) notFound();
    [supply] = await db.select().from(supplies).where(eq(supplies.id, supplyId));
    if (!supply) notFound();
  }

  return (
    <>
      <h1 className="mt-2 mb-5 break-words text-3xl font-bold tracking-tight">
        {supply ? `Editar ${supply.name}` : "Nuevo insumo"}
      </h1>
      <SupplyForm key={id} supply={supply} units={SUPPLY_UNITS} />
    </>
  );
}
