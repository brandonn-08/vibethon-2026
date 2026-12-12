import { connection } from "next/server";
import { ProductImage } from "@/components/product-image";
import { formatMoney, priceWithIva } from "@/lib/money";
import { heladoDelDia } from "@/lib/reports";

export async function DailyIceCream({ ivaRateBp }: { ivaRateBp: number }) {
  await connection();
  const picked = await heladoDelDia();
  if (!picked) return null;

  return (
    <section id="helado-del-dia" className="bg-[var(--dome-1)] px-4 pb-8" aria-labelledby="daily-ice-cream">
      <div className="mx-auto flex max-w-6xl items-center gap-4 rounded-3xl bg-surface p-5 sm:gap-6 sm:p-6">
        <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl sm:size-28 self-start sm:self-center">
          <ProductImage src={picked.imageUrl} alt={picked.name} category={picked.categoryName} sizes="112px" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 id="daily-ice-cream" className="text-sm font-semibold text-brand dark:text-brand-3">
            <span aria-hidden>🍨 </span>Helado del día
          </h2>
          <p className="mt-1 font-display text-2xl text-brand-2 dark:text-foreground">{picked.name}</p>
          {picked.description && <p className="mt-1 text-sm text-muted">{picked.description}</p>}
          <p className="mt-1 text-xs font-semibold text-muted">
            {picked.quantity ? `El más pedido esta semana · ${picked.quantity} ${picked.quantity === 1 ? "vendido" : "vendidos"}` : "Recomendado de la casa"}
          </p>
          <p className="mt-2 inline-block rounded-full bg-brand-3 px-3 py-1 font-bold text-brand-2 tabular-nums sm:hidden">
            {formatMoney(priceWithIva(picked.priceCents, ivaRateBp))}
          </p>
        </div>
        <p className="hidden rounded-full bg-brand-3 px-4 py-2 font-bold whitespace-nowrap text-brand-2 tabular-nums sm:block">
          {formatMoney(priceWithIva(picked.priceCents, ivaRateBp))}
        </p>
      </div>
    </section>
  );
}

export function DailyIceCreamSkeleton() {
  return (
    <div aria-hidden className="bg-[var(--dome-1)] px-4 pb-8">
      <div className="skeleton mx-auto h-36 max-w-6xl rounded-3xl" />
    </div>
  );
}
