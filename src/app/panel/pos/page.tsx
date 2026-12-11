import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getActiveProductsWithAvailability, getCategories } from "@/lib/catalog";
import { getIvaRateBp } from "@/lib/settings";
import { PosClient } from "./pos-client";

export const metadata: Metadata = { title: "Punto de venta" };

export default function PosPage() {
  return (
    <Suspense fallback={<PosSkeleton />}>
      <PosData />
    </Suspense>
  );
}

// Lee la base en cada visita: un cambio de precio se ve de inmediato aquí.
async function PosData() {
  await requireUser(); // layout y página se renderizan en paralelo: cada página valida la sesión
  const [products, categories, ivaRateBp] = await Promise.all([
    getActiveProductsWithAvailability(),
    getCategories(),
    getIvaRateBp(),
  ]);
  return (
    <PosClient
      products={products}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      ivaRateBp={ivaRateBp}
    />
  );
}

function PosSkeleton() {
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <div>
        <div className="skeleton h-10 w-72" />
        <div className="mt-4 flex gap-2">
          {Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton h-9 w-24" />)}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 12 }, (_, i) => <div key={i} className="skeleton h-48" />)}
        </div>
      </div>
      <div className="skeleton h-[32rem]" />
    </div>
  );
}
