"use client";

import { useActionState, useRef, useState } from "react";
import { ProductImage } from "@/components/product-image";
import { parseMoneyToCents } from "@/lib/money";
import { saveProduct, type CatalogState } from "./actions";
import { Feedback } from "./controls";
import { fieldClass, MAX_PRODUCT_IMAGE_BYTES, primaryClass } from "./fields";

type ProductFields = {
  id: number;
  name: string;
  description: string;
  categoryId: number;
  priceCents: number;
  active: boolean;
  featured: boolean;
  imageUrl: string | null;
};

type Category = { id: number; name: string };

export function ProductForm({ product, categories }: { product?: ProductFields; categories: Category[] }) {
  const [name, setName] = useState(product?.name ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(String(product?.categoryId ?? ""));
  const [price, setPrice] = useState(product ? (product.priceCents / 100).toFixed(2) : "");
  const [featured, setFeatured] = useState(product?.featured ?? false);
  const [active, setActive] = useState(product?.active ?? false);
  const imageReference = useRef("");

  const [state, action, pending] = useActionState(async (prev: CatalogState, data: FormData) => {
    const priceCents = parseMoneyToCents(price);
    if (!name.trim()) return { error: "Escribe el nombre del producto." };
    if (priceCents === null || !Number.isSafeInteger(priceCents)) {
      return { error: "Escribe un precio válido con hasta dos decimales." };
    }

    const image = data.get("image");
    data.delete("image");
    if (image instanceof File && image.size > MAX_PRODUCT_IMAGE_BYTES) {
      return { error: "La imagen debe pesar como máximo 4 MB." };
    }

    if (image instanceof File && image.size > 0 && !imageReference.current) {
      const upload = new FormData();
      upload.set("image", image);

      try {
        const response = await fetch("/panel/catalogo/imagen", {
          method: "POST",
          headers: { "x-catalog-image": "1" },
          body: upload,
        });
        const result = await response.json() as { reference?: string; error?: string };
        if (!response.ok || !result.reference) return { error: result.error ?? "No se pudo subir la imagen." };
        imageReference.current = result.reference;
      } catch {
        return { error: "No se pudo subir la imagen. Selecciónala e intenta de nuevo." };
      }
    }

    if (imageReference.current) data.set("imageReference", imageReference.current);
    const result = await saveProduct(product?.id ?? null, prev, data);
    if (result.ok) imageReference.current = "";
    return result;
  }, {} as CatalogState);

  return (
    <form action={action} className="rounded-2xl border border-border bg-surface p-4 sm:p-6">
      <fieldset disabled={pending} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">
          Nombre
          <input name="name" required value={name} onChange={(e) => setName(e.target.value)} className={fieldClass} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          Descripción
          <textarea name="description" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className={fieldClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Categoría
            <select name="categoryId" required value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={fieldClass}>
              <option value="" disabled>Selecciona una categoría</option>
              {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Precio en USD (sin IVA)
            <input name="price" type="text" inputMode="decimal" placeholder="4,50" required value={price} onChange={(e) => setPrice(e.target.value)} className={fieldClass} />
          </label>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {product?.imageUrl && (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
              <ProductImage src={product.imageUrl} alt={product.name} sizes="64px" />
            </div>
          )}
          <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium">
            Imagen (máx. 4 MB)
            <input
              type="file"
              name="image"
              accept="image/*"
              onChange={() => { imageReference.current = ""; }}
              className={`${fieldClass} text-muted file:mr-3 file:font-medium file:text-brand`}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-5 text-sm font-medium">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="featured" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="size-4 accent-brand" />
            Destacado
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="active" checked={active} disabled={!product} onChange={(e) => setActive(e.target.checked)} className="size-4 accent-brand" />
            Activo
          </label>
          {!product && <p className="basis-full text-xs font-normal text-muted">Nace inactivo: actívalo cuando tenga su receta.</p>}
        </div>

        <Feedback state={state} success="Producto guardado." />
        <button type="submit" className={`justify-self-start ${primaryClass}`}>
          {pending ? "Guardando…" : product ? "Guardar cambios" : "Crear producto"}
        </button>
      </fieldset>
    </form>
  );
}
