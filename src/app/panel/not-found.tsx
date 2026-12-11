import Link from "next/link";

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-title" className="mx-auto my-auto w-full max-w-lg px-4 py-12 text-center">
      <div className="rounded-3xl border border-border bg-surface-2 p-6 sm:p-8">
        <div aria-hidden="true" className="relative mx-auto mb-5 w-fit">
          <span className="absolute inset-x-0 bottom-0 h-3 rounded-[50%] bg-brand-3/60" />
          <span className="relative block rotate-45 text-6xl leading-none">🍦</span>
        </div>
        <h1 id="not-found-title" className="text-2xl font-bold text-foreground">Esta página no existe</h1>
        <p className="mt-2 text-muted">El registro que buscas ya no está disponible o la dirección cambió.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/panel" className="inline-flex min-h-11 items-center rounded-xl bg-brand px-5 py-2 font-semibold text-white">
            Volver al panel
          </Link>
          <Link href="/panel/facturas" className="inline-flex min-h-11 items-center rounded-xl border border-border bg-surface px-5 py-2 font-semibold text-foreground">
            Ver facturas
          </Link>
        </div>
      </div>
    </section>
  );
}
