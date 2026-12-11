import { and, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand";
import { ProductImage } from "@/components/product-image";
import { ThemeToggle } from "@/components/theme-toggle";
import { db, promotions } from "@/db";
import { getActiveProductsWithAvailability } from "@/lib/catalog";
import { formatMoney, priceWithIva } from "@/lib/money";
import { getSettings } from "@/lib/settings";

export default function Home() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2">
            <Logo size={40} />
            <span className="font-serif text-xl font-semibold text-brand">Rosinelda</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex" aria-label="Secciones">
            <a href="#menu" className="hover:text-brand">Menú</a>
            <a href="#promociones" className="hover:text-brand">Promociones</a>
            <a href="#nosotros" className="hover:text-brand">Nosotros</a>
            <a href="#contacto" className="hover:text-brand">Contacto</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-md shadow-brand/30 transition hover:brightness-110">
              Ingresar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeContent />
        </Suspense>
      </main>
    </>
  );
}

async function HomeContent() {
  await connection(); // datos siempre frescos: un cambio en el panel se ve al instante
  const now = new Date();
  const [settings, products, promos] = await Promise.all([
    getSettings(),
    getActiveProductsWithAvailability(),
    db
      .select()
      .from(promotions)
      .where(
        and(
          eq(promotions.active, true),
          or(isNull(promotions.startsAt), lte(promotions.startsAt, now)),
          or(isNull(promotions.endsAt), gte(promotions.endsAt, now)),
        ),
      )
      .orderBy(desc(promotions.id)),
  ]);
  const iva = Number(settings.iva_rate_bp) || 1500;
  const featured = products.filter((p) => p.featured).slice(0, 4);
  const byCategory = Map.groupBy(products, (p) => p.categoryName);
  const wa = settings.store_whatsapp.replace(/\D/g, "");

  return (
    <>
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div aria-hidden className="absolute -top-40 -right-40 size-[32rem] rounded-full bg-brand/20 blur-3xl" />
        <div aria-hidden className="absolute -bottom-40 -left-40 size-[28rem] rounded-full bg-brand-3/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="animate-fade-up">
            <p className="inline-flex items-center gap-2 rounded-full bg-brand/10 px-3 py-1 text-sm font-semibold text-brand">
              🍦 Desde {settings.store_since} en Ibarra
            </p>
            <h1 className="mt-4 font-serif text-5xl leading-tight font-bold md:text-6xl">
              El placer de <span className="text-brand">saborear</span>
            </h1>
            <p className="mt-4 max-w-md text-lg text-muted">
              Helados artesanales, copas, frutas frescas y cafetería. {settings.store_tagline}.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#menu" className="rounded-full bg-brand px-6 py-3 font-semibold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5 hover:brightness-110">
                Ver el menú
              </a>
              <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="rounded-full border-2 border-brand-2/20 px-6 py-3 font-semibold transition hover:border-brand hover:text-brand">
                Pedir por WhatsApp
              </a>
            </div>
          </div>
          <div className="relative aspect-square w-full max-w-md justify-self-center">
            <div className="absolute inset-6 rotate-6 rounded-[3rem] bg-brand" aria-hidden />
            <div className="absolute inset-6 -rotate-3 overflow-hidden rounded-[3rem] border-4 border-surface shadow-2xl">
              {featured[0]?.imageUrl ? (
                <Image src={featured[0].imageUrl} alt={featured[0].name} fill priority sizes="(max-width: 768px) 90vw, 450px" className="object-cover" />
              ) : (
                <div className="grid size-full place-items-center bg-brand-3"><Logo size={200} /></div>
              )}
            </div>
            <div className="absolute -bottom-2 left-0 rounded-2xl bg-surface px-4 py-3 shadow-xl">
              <p className="text-xs text-muted">La favorita</p>
              <p className="font-semibold">{featured[0]?.name ?? "Copa Rosinelda"}</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Destacados ── */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-12" aria-labelledby="destacados">
          <h2 id="destacados" className="font-serif text-3xl font-bold">Los más pedidos</h2>
          <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {featured.map((p) => (
              <li key={p.id} className="group overflow-hidden rounded-3xl border border-border bg-surface transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative aspect-square overflow-hidden">
                  <ProductImage src={p.imageUrl} alt={p.name} category={p.categoryName} className="transition duration-500 group-hover:scale-110" />
                </div>
                <div className="p-4">
                  <h3 className="font-semibold">{p.name}</h3>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>
                  <p className="mt-2 text-lg font-bold text-brand tabular-nums">{formatMoney(priceWithIva(p.priceCents, iva))}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ── Promociones ── */}
      <section id="promociones" className="scroll-mt-20 bg-brand py-14 text-white" aria-labelledby="promos-title">
        <div className="mx-auto max-w-6xl px-4">
          <h2 id="promos-title" className="font-serif text-3xl font-bold">Promociones</h2>
          {promos.length === 0 ? (
            <p className="mt-4 text-white/80">Pronto tendremos nuevas promociones. ¡Síguenos!</p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {promos.map((p) => (
                <li key={p.id} className="relative overflow-hidden rounded-3xl bg-white/10 backdrop-blur transition hover:bg-white/15">
                  {p.imageUrl && (
                    <div className="relative aspect-video">
                      <Image src={p.imageUrl} alt="" fill sizes="(max-width: 768px) 100vw, 33vw" className="object-cover" />
                    </div>
                  )}
                  {p.badge && (
                    <span className="absolute top-3 right-3 rounded-full bg-brand-3 px-3 py-1 text-sm font-bold text-brand-2 shadow">{p.badge}</span>
                  )}
                  <div className="p-5">
                    <h3 className="text-lg font-bold">{p.title}</h3>
                    <p className="mt-1 text-sm text-white/85">{p.description}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* ── Menú completo ── */}
      <section id="menu" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14" aria-labelledby="menu-title">
        <h2 id="menu-title" className="font-serif text-3xl font-bold">Nuestro menú</h2>
        <p className="mt-1 text-sm text-muted">Precios en USD, IVA incluido.</p>
        <div className="mt-8 space-y-10">
          {[...byCategory].map(([cat, items]) => (
            <div key={cat}>
              <h3 className="text-xl font-semibold text-brand">{cat}</h3>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 transition hover:border-brand/40">
                    <div className="relative size-16 shrink-0 overflow-hidden rounded-xl">
                      <ProductImage src={p.imageUrl} alt={p.name} category={p.categoryName} sizes="64px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{p.name}</p>
                      <p className="line-clamp-1 text-xs text-muted">{p.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-brand tabular-nums">{formatMoney(priceWithIva(p.priceCents, iva))}</p>
                      {p.available === 0 && <p className="text-[11px] text-muted">Agotado hoy</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* ── Nosotros ── */}
      <section id="nosotros" className="scroll-mt-20 bg-surface-2 py-14" aria-labelledby="nosotros-title">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 md:grid-cols-[auto_1fr]">
          <Logo size={160} className="mx-auto shadow-xl" />
          <div>
            <h2 id="nosotros-title" className="font-serif text-3xl font-bold">Una tradición ibarreña desde {settings.store_since}</h2>
            <p className="mt-3 text-muted">
              En Rosinelda preparamos helados artesanales con fruta natural de la región, copas que han acompañado a
              varias generaciones de familias imbabureñas, y una cafetería para compartir. Todo hecho en casa, todos los días.
            </p>
            <ul className="mt-5 flex flex-wrap gap-3 text-sm">
              <li className="rounded-full bg-surface px-4 py-2 shadow-sm">🍓 100 % fruta natural</li>
              <li className="rounded-full bg-surface px-4 py-2 shadow-sm">🍨 Helado artesanal</li>
              <li className="rounded-full bg-surface px-4 py-2 shadow-sm">☕ Cafetería</li>
            </ul>
          </div>
        </div>
      </section>

      {/* ── Contacto ── */}
      <section id="contacto" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14" aria-labelledby="contacto-title">
        <h2 id="contacto-title" className="font-serif text-3xl font-bold">Visítanos</h2>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <ContactCard icon="📍" title="Dirección" text={settings.store_address} />
          <ContactCard icon="🕒" title="Horario" text={settings.store_hours} />
          <ContactCard icon="📞" title="Contacto" text={`${settings.store_phone} · ${settings.store_email}`} />
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href={`https://wa.me/${wa}`} target="_blank" rel="noopener" className="rounded-full bg-emerald-500 px-5 py-2.5 font-semibold text-white">WhatsApp</a>
          <a href={settings.store_instagram} target="_blank" rel="noopener" className="rounded-full border border-border px-5 py-2.5 font-semibold hover:border-brand hover:text-brand">Instagram</a>
          <a href={settings.store_facebook} target="_blank" rel="noopener" className="rounded-full border border-border px-5 py-2.5 font-semibold hover:border-brand hover:text-brand">Facebook</a>
        </div>
      </section>

      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        © {new Date().getFullYear()} {settings.store_name} · {settings.store_tagline} · Ibarra, Ecuador
      </footer>
    </>
  );
}

function ContactCard({ icon, title, text }: { icon: string; title: string; text: string }) {
  return (
    <div className="rounded-3xl border border-border bg-surface p-5">
      <p className="text-3xl">{icon}</p>
      <p className="mt-2 font-semibold">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-24 md:grid-cols-2">
      <div className="space-y-4">
        <div className="skeleton h-8 w-48" />
        <div className="skeleton h-16 w-full" />
        <div className="skeleton h-6 w-3/4" />
      </div>
      <div className="skeleton aspect-square" />
    </div>
  );
}
