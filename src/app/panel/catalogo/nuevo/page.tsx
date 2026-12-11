import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { getCategories } from "@/lib/catalog";
import { ProductForm } from "../product-form";

export const metadata: Metadata = { title: "Nuevo producto" };

export default function NewProductPage() {
  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div>
        <Link href="/panel/catalogo" className="inline-flex min-h-11 items-center text-sm font-medium text-brand hover:underline dark:text-brand-3">← Catálogo</Link>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Nuevo producto</h1>
      </div>
      <Suspense fallback={<div className="skeleton h-96" />}>
        <NewProduct />
      </Suspense>
    </div>
  );
}

async function NewProduct() {
  await requireUser("admin");
  const categories = await getCategories();
  return <ProductForm categories={categories} />;
}
