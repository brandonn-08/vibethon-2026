import { and, desc, eq, gte, isNull, lte, or } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense, type CSSProperties } from "react";
import { Logo } from "@/components/brand";
import { IceCreamBuilder } from "@/components/ice-cream-builder";
import { ProductImage } from "@/components/product-image";
import { SocialLinks } from "@/components/social-links";
import { db, promotions, reviews } from "@/db";
import { getActiveProductsWithAvailability } from "@/lib/catalog";
import { heladoDelDia, masPedidos } from "@/lib/reports";
import { formatMoney, priceWithIva } from "@/lib/money";
import { getSettings, type Settings } from "@/lib/settings";
import { DailyIceCream, DailyIceCreamSkeleton } from "./_home/daily-ice-cream";
import { Drip, Fruit } from "./_home/fruits";
import { MapCard } from "./_home/map-card";
import { OpenStatus } from "./_home/open-status";
import { Carousel } from "./_home/carousel";
import { HeroStage, type HeroItem } from "./_home/hero-stage";
import { Reviews } from "./_home/reviews";
import { SiteHeader } from "./_home/site-header";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <Suspense fallback={<HomeSkeleton />}>
          <HomeContent />
        </Suspense>
      </main>
    </>
  );
}

const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");

async function HomeContent() {
  await connection(); // datos siempre frescos: un cambio en el panel se ve al instante
  const now = new Date();
  const [settings, products, promos, reviewRows] = await Promise.all([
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
    db.select().from(reviews).where(eq(reviews.active, true)).orderBy(reviews.id),
  ]);
  const ivaBp = Number(settings.iva_rate_bp);
  const iva =
    Number.isInteger(ivaBp) && ivaBp >= 0 && ivaBp <= 10000 ? ivaBp : 1500; // 0 % es válido
  const price = (cents: number) => formatMoney(priceWithIva(cents, iva));
  const withPhoto = products.filter((p) => p.imageUrl);
  const heroItems: HeroItem[] = [
    ...withPhoto.filter((p) => p.featured),
    ...withPhoto.filter((p) => !p.featured),
  ]
    .slice(0, 7)
    .map((p) => ({
      id: p.id,
      name: p.name,
      imageUrl: p.imageUrl!,
      price: price(p.priceCents),
    }));
  // «Los más pedidos» sale de las ventas reales (sin repetir el Helado del día ni ofrecer agotados).
  const featured = await masPedidos(4, (await heladoDelDia())?.id);
  const fromSales = featured.some((p) => p.quantity > 0);
  const aboutPhoto =
    withPhoto.find((p) => p.name === "Copa Rosinelda") ?? withPhoto[0];
  // Los envases del constructor no son productos de menú: se eligen en «Arma tu helado».
  const byCategory = [
    ...Map.groupBy(
      products.filter((p) => p.categoryKind !== "base"),
      (p) => p.categoryName,
    ),
  ];
  const builderProducts = products.map((p) => ({
    id: p.id,
    name: p.name,
    priceCents: p.priceCents,
    available: p.available,
    kind: p.categoryKind,
  }));
  const wa = settings.store_whatsapp.replace(/\D/g, "");
  const years = new Date().getFullYear() - Number(settings.store_since || 1988);
  const socials = {
    instagram: settings.store_instagram,
    facebook: settings.store_facebook,
    tiktok: settings.store_tiktok,
    youtube: settings.store_youtube,
    x: settings.store_x,
  };
  const mapQuery = encodeURIComponent(
    `${settings.store_name}, ${settings.store_address}`,
  );

  return (
    <>
      {/* ── Hero ── */}
      {heroItems.length > 0 ? (
        <HeroStage items={heroItems}>
          <HeroText settings={settings} wa={wa} />
        </HeroStage>
      ) : (
        <section className="bg-[var(--dome-1)] pt-32">
          <HeroText settings={settings} wa={wa} />
        </section>
      )}

      <Suspense fallback={<DailyIceCreamSkeleton />}>
        <DailyIceCream ivaRateBp={iva} />
      </Suspense>

      {/* ── Los más pedidos ── */}
      {featured.length > 0 && (
        <section className="relative overflow-x-clip" aria-labelledby="destacados">
          <Drip className="text-[var(--dome-1)]" />
          <div className="mx-auto max-w-6xl px-4 pt-10 pb-20">
            <SectionTitle
              id="destacados"
              kicker={fromSales ? "Según las ventas del último mes" : "Los favoritos de Ibarra"}
              title="Los más pedidos"
            />
            <ul className="mt-12 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-4">
              {featured.map((p, i) => (
                <li key={p.id} className="group text-center">
                  <a href={`#p-${p.id}`} className="block">
                    <div className="relative mx-auto aspect-square w-[85%]">
                      <div
                        aria-hidden
                        className="absolute inset-0 rounded-full bg-brand/15 transition duration-500 group-hover:scale-110 group-hover:bg-brand/25"
                        style={{ transform: `rotate(${i * 40}deg)` }}
                      />
                      <div className="absolute inset-[6%] overflow-hidden rounded-full border-[6px] border-white shadow-xl transition duration-500 group-hover:-translate-y-2 group-hover:rotate-3 dark:border-surface">
                        <ProductImage
                          src={p.imageUrl}
                          alt={p.name}
                          category={p.categoryName}
                          sizes="(max-width: 768px) 45vw, 260px"
                          framed
                        />
                      </div>
                      <Image
                        src={
                          [
                            "/hero/fresa.webp",
                            "/hero/cereza.webp",
                            "/hero/kiwi.webp",
                            "/hero/frambuesa.webp",
                          ][i % 4]
                        }
                        alt=""
                        width={56}
                        height={56}
                        style={{ height: "auto" }}
                        className="pointer-events-none absolute -right-1 bottom-2 w-12 drop-shadow-lg transition duration-500 group-hover:-translate-y-3 group-hover:rotate-12 md:w-14"
                      />
                    </div>
                    <h3 className="mt-4 font-display text-xl text-brand-2 dark:text-foreground">
                      {p.name}
                    </h3>
                    <p className="mx-auto mt-1 line-clamp-2 max-w-[22ch] text-sm text-muted">
                      {p.description}
                    </p>
                    <p className="mt-2 inline-block rounded-full bg-brand px-3 py-1 text-sm font-bold text-white tabular-nums">
                      {price(p.priceCents)}
                    </p>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ── Promociones ── */}
      <section
        id="promociones"
        className="relative scroll-mt-20 bg-surface-2"
        aria-labelledby="promos-title"
      >
        <Drip className="text-background" />
        <Fruit
          name="mora"
          size={40}
          depth={0}
          className="top-20 right-[10%]"
          float={{ dur: 6 }}
        />
        <Fruit
          name="naranja"
          blur
          size={80}
          depth={0}
          className="bottom-10 left-[2%] hidden md:block"
          float={{ dur: 8 }}
        />
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
          <SectionTitle
            id="promos-title"
            kicker="Solo por tiempo limitado"
            title="Promociones"
          />
          {promos.length === 0 ? (
            <p className="mt-6 text-center text-muted">
              Pronto tendremos nuevas promociones. ¡Síguenos en redes!
            </p>
          ) : (
            <div className="-mx-4 mt-6">
              <Carousel
                label="Promociones"
                widthClassName="[--slide:88%] md:[--slide:min(900px,85%)]"
              >
                {promos.map((p, i) => (
                  <div
                    key={p.id}
                    className="grid items-center gap-0 md:grid-cols-[1.1fr_1fr]"
                  >
                    <div
                      className={`relative aspect-[4/3] overflow-hidden rounded-[2rem] border-8 border-white bg-brand/20 shadow-2xl dark:border-surface ${
                        i % 2 ? "md:rotate-2" : "md:-rotate-2"
                      }`}
                    >
                      {p.imageUrl ? (
                        <Image
                          src={p.imageUrl}
                          alt=""
                          fill
                          sizes="(max-width: 768px) 88vw, 480px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="grid size-full place-items-center text-7xl">
                          🍨
                        </div>
                      )}
                      {p.badge && (
                        <span className="absolute top-4 left-4 rotate-[-6deg] rounded-full bg-brand-3 px-4 py-1.5 font-display text-lg text-brand-2 shadow-lg">
                          {p.badge}
                        </span>
                      )}
                    </div>
                    <div className="relative z-10 -mt-10 mx-4 rounded-[2rem] bg-surface p-6 shadow-xl md:mt-0 md:-ml-10 md:mr-0 md:p-8">
                      <h3 className="font-display text-3xl leading-tight text-brand dark:text-brand-3">
                        {p.title}
                      </h3>
                      <p className="mt-3 text-muted">{p.description}</p>
                      <a
                        href={`https://wa.me/${wa}?text=${encodeURIComponent(`Hola Rosinelda, quiero la promoción: ${p.title}`)}`}
                        target="_blank"
                        rel="noopener"
                        className="mt-5 inline-flex min-h-11 items-center rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5"
                      >
                        ¡La quiero!
                      </a>
                    </div>
                  </div>
                ))}
              </Carousel>
            </div>
          )}
        </div>
      </section>

      {/* ── Constructor de helado ── */}
      <section
        id="arma-tu-helado"
        className="relative scroll-mt-16 bg-sky/15"
        aria-labelledby="builder-title"
      >
        <div className="mx-auto max-w-5xl px-4 py-16">
          <SectionTitle
            id="builder-title"
            kicker="Paso a paso, precio en vivo"
            title="Arma tu helado"
          />
          <div className="mt-8 rounded-[2rem] border border-border bg-surface p-4 shadow-xl shadow-brand/5 sm:p-6">
            <div className="dark:[&_.text-brand]:text-brand-3 dark:[&_.text-cherry]:text-brand-3">
              <IceCreamBuilder
                products={builderProducts}
                ivaRateBp={iva}
                whatsapp={wa}
              />
            </div>
          </div>
        </div>
      </section>

      {/* ── Menú completo ── */}
      <section
        id="menu"
        className="relative scroll-mt-16"
        aria-labelledby="menu-title"
      >
        <Drip className="text-surface-2" />
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
          <SectionTitle
            id="menu-title"
            kicker="Precios en USD, IVA incluido"
            title="Nuestro menú"
          />
          <nav
            className="sticky top-16 z-20 -mx-4 mt-8 flex gap-2 overflow-x-auto [scrollbar-width:none] bg-background/90 px-4 py-3 backdrop-blur md:top-20 md:justify-center"
            aria-label="Categorías del menú"
          >
            {byCategory.map(([cat]) => (
              <a
                key={cat}
                href={`#cat-${slug(cat)}`}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-brand/30 px-4 py-1.5 text-sm font-semibold text-brand-2 transition hover:border-brand hover:bg-brand hover:text-white dark:text-foreground"
              >
                {cat}
              </a>
            ))}
          </nav>
          <div className="mt-8 space-y-14">
            {byCategory.map(([cat, items]) => (
              <div key={cat} id={`cat-${slug(cat)}`} className="scroll-mt-36">
                <h3 className="flex items-center gap-3 font-display text-3xl text-brand-2 dark:text-brand-3">
                  {cat}
                  <span className="h-px flex-1 bg-gradient-to-r from-brand/40 to-transparent" />
                </h3>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((p) => (
                    <li
                      key={p.id}
                      id={`p-${p.id}`}
                      className="group flex scroll-mt-40 items-center gap-4 rounded-3xl border border-border bg-surface p-3 transition duration-300 hover:-translate-y-1 hover:border-brand/40 hover:shadow-lg target:ring-4 target:ring-brand/40"
                    >
                      <div className="relative size-20 shrink-0 overflow-hidden rounded-full border-4 border-surface-2 shadow-md">
                        <ProductImage
                          src={p.imageUrl}
                          alt={p.name}
                          category={p.categoryName}
                          sizes="80px"
                          framed
                          className="transition duration-500 group-hover:scale-110"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{p.name}</p>
                        <p className="line-clamp-2 text-xs text-muted">
                          {p.description}
                        </p>
                        {p.available === 0 && (
                          <p className="mt-1 inline-block rounded-full bg-cherry/10 px-2 py-0.5 text-[11px] font-semibold text-cherry dark:text-brand-3">
                            Agotado hoy
                          </p>
                        )}
                      </div>
                      <p className="self-start rounded-full bg-brand/10 px-3 py-1 text-sm font-bold text-brand dark:text-brand-3 tabular-nums">
                        {price(p.priceCents)}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Nosotros ── */}
      <section
        id="nosotros"
        className="relative overflow-x-clip scroll-mt-16 bg-brand-2 text-white"
        aria-labelledby="nosotros-title"
      >
        <Drip className="text-background" />
        <Fruit
          name="cereza"
          size={80}
          depth={0}
          className="top-24 right-[6%] hidden md:block"
          float={{ dur: 7, tilt: 12 }}
        />
        <Fruit
          name="mora"
          size={36}
          depth={0}
          className="bottom-24 left-[45%]"
          float={{ dur: 5 }}
        />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-10 pb-24 md:grid-cols-2">
          <div>
            <p className="font-display text-2xl text-brand-3">
              Una tradición ibarreña
            </p>
            <h2
              id="nosotros-title"
              className="mt-1 font-display text-5xl leading-tight md:text-6xl"
            >
              Más de {years} años endulzando Imbabura
            </h2>
            <p className="mt-5 text-lg text-white/85">
              Heladería, frutería y cafetería icónica que abre sus puertas desde{" "}
              {settings.store_since} para brindar un producto natural y de alta
              calidad. Preparamos todo de forma artesanal, con frutas escogidas
              una a una.
            </p>
            <dl className="mt-8 grid grid-cols-3 gap-3 text-center">
              {[
                ["100 %", "natural"],
                [settings.store_since, "nuestro inicio"],
                [`${products.length}+`, "delicias"],
              ].map(([n, l]) => (
                <div
                  key={l}
                  className="rounded-3xl bg-white/10 px-2 py-4 backdrop-blur"
                >
                  <dt className="sr-only">{l}</dt>
                  <dd className="font-display text-3xl text-brand-3">{n}</dd>
                  <dd className="text-xs text-white/75 uppercase">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div
              aria-hidden
              className="absolute inset-0 translate-x-4 translate-y-4 rotate-3 rounded-[2.5rem] bg-brand"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem] border-8 border-white/90 shadow-2xl">
              {aboutPhoto && (
                <Image
                  src={aboutPhoto.imageUrl!}
                  alt={aboutPhoto.name}
                  fill
                  sizes="(max-width: 768px) 90vw, 450px"
                  className="object-cover"
                />
              )}
            </div>
            <Logo
              size={112}
              className="absolute -bottom-6 -left-6 border-4 border-brand-3 shadow-xl"
            />
          </div>
        </div>
      </section>

      {/* ── Reseñas (solo si hay reseñas reales cargadas en src/lib/reviews.ts) ── */}
      <Reviews reviews={reviewRows} reviewsUrl={settings.store_reviews_url} />

      {/* ── Contacto ── */}
      <section
        id="contacto"
        className="relative scroll-mt-16"
        aria-labelledby="contacto-title"
      >
        <Drip
          className={reviewRows.length > 0 ? "text-surface-2" : "text-brand-2"}
        />
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-20">
          <SectionTitle
            id="contacto-title"
            kicker="Te esperamos"
            title="Visítanos"
          />
          <div className="mt-10 grid items-stretch gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
            <div className="flex flex-col gap-4">
              <ContactCard
                icon="📍"
                title="Dirección"
                text={settings.store_address}
                color="bg-brand"
              />
              <ContactCard
                icon="🕒"
                title="Horario"
                text={settings.store_hours}
                color="bg-sky"
              />
              <ContactCard
                icon="📞"
                title="Contacto"
                text={`${settings.store_phone} · ${settings.store_email}`}
                color="bg-brand-3"
              />
              <div className="mt-2 flex flex-wrap items-center gap-4">
                <a
                  href={`https://wa.me/${wa}`}
                  target="_blank"
                  rel="noopener"
                  className="inline-flex min-h-12 items-center rounded-full bg-brand px-6 py-3 font-bold text-white shadow-lg shadow-brand/30 transition hover:-translate-y-0.5"
                >
                  Escríbenos por WhatsApp
                </a>
                <SocialLinks
                  links={socials}
                  itemClassName="border-2 border-brand/25 bg-surface text-brand transition hover:border-brand hover:bg-brand hover:text-white dark:text-brand-3"
                />
              </div>
            </div>
            <figure className="relative min-h-80 overflow-hidden rounded-[2rem] border-8 border-white bg-surface-2 shadow-2xl md:min-h-0 dark:border-surface">
              <MapCard name={settings.store_name} address={settings.store_address} />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="absolute right-4 bottom-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5"
              >
                📍 Cómo llegar
              </a>
            </figure>
          </div>
        </div>
      </section>

      {/* ── Pie ── */}
      <footer className="relative bg-brand-2 text-white">
        <Drip className="text-background" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-6 pb-10 md:grid-cols-[auto_1fr_1fr_1fr]">
          <Logo size={120} className="shadow-xl" />
          <div>
            <p className="font-display text-xl">Menú</p>
            <ul className="mt-3 space-y-1.5 text-sm text-white/85">
              {byCategory.map(([cat]) => (
                <li key={cat}>
                  <a
                    href={`#cat-${slug(cat)}`}
                    className="inline-flex min-h-11 items-center hover:text-white hover:underline"
                  >
                    {cat}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-display text-xl">Visítanos</p>
            <p className="mt-3 text-sm text-white/85">
              {settings.store_address}
            </p>
            <p className="mt-2 text-sm text-white/85">{settings.store_hours}</p>
            <SocialLinks
              links={socials}
              className="mt-4"
              itemClassName="bg-white/15 text-white hover:bg-brand"
            />
          </div>
          <div>
            <p className="font-display text-xl">Personal</p>
            <p className="mt-3 text-sm text-white/85">
              Ventas, facturación e inventario de la heladería.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-brand px-5 py-2 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5"
            >
              Ingresar al sistema
            </Link>
          </div>
        </div>
        <p className="border-t border-white/20 py-5 text-center text-xs text-white/75">
          © {new Date().getFullYear()} {settings.store_name} · heladería ·
          frutería · cafetería · Ibarra, Ecuador
        </p>
      </footer>
    </>
  );
}

const enterVars = (y: string, delay: string) =>
  ({ "--from-y": y, "--delay": delay }) as CSSProperties;

function HeroText({ settings, wa }: { settings: Settings; wa: string }) {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-8 pb-24 text-center text-white md:pt-4 md:pb-28 [@media(min-width:1024px)_and_(max-height:800px)]:pt-1 [@media(min-width:1024px)_and_(max-height:800px)]:pb-14">
      <p
        className="hero-enter font-display text-2xl text-brand-3 md:text-3xl"
        style={enterVars("30px", "700ms")}
      >
        Desde {settings.store_since} en Ibarra
      </p>
      <h1
        className="hero-enter mt-1 font-display text-5xl leading-[1.05] drop-shadow-[0_4px_18px_rgba(92,48,13,.35)] sm:text-6xl md:text-7xl [@media(min-width:1024px)_and_(max-height:800px)]:text-[clamp(2.5rem,7vh,3.5rem)]"
        style={enterVars("40px", "850ms")}
      >
        El placer de saborear
      </h1>
      <p
        className="hero-enter mx-auto mt-4 max-w-xl text-lg text-white/90 [@media(min-width:1024px)_and_(max-height:800px)]:mt-2"
        style={enterVars("40px", "1000ms")}
      >
        Heladería · frutería · cafetería. Helados artesanales, copas y frutas
        100 % naturales preparadas cada día.
      </p>
      <OpenStatus hours={settings.store_hours} />
      <div
        className="hero-enter mt-8 flex flex-wrap justify-center gap-3 [@media(min-width:1024px)_and_(max-height:800px)]:mt-4"
        style={enterVars("40px", "1150ms")}
      >
        <a
          href="#arma-tu-helado"
          className="hidden rounded-full bg-brand px-7 py-3.5 font-bold text-white shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:brightness-110 [@media(min-width:1024px)_and_(max-height:800px)]:inline-flex [@media(min-width:1024px)_and_(max-height:800px)]:items-center"
        >
          Arma tu helado
        </a>
        <a
          href="#menu"
          className="[@media(min-width:1024px)_and_(max-height:800px)]:bg-white [@media(min-width:1024px)_and_(max-height:800px)]:text-brand rounded-full bg-brand px-7 py-3.5 font-bold text-white shadow-xl shadow-black/20 transition hover:-translate-y-0.5 hover:brightness-110"
        >
          Explora nuestro menú
        </a>
        <a
          href={`https://wa.me/${wa}`}
          target="_blank"
          rel="noopener"
          className="rounded-full border-2 border-white/70 px-7 py-3.5 font-bold text-white transition hover:bg-white/10"
        >
          Pide por WhatsApp
        </a>
      </div>
    </div>
  );
}

function SectionTitle({
  id,
  kicker,
  title,
}: {
  id: string;
  kicker: string;
  title: string;
}) {
  return (
    <div className="text-center">
      <p className="font-display text-xl text-brand dark:text-brand-3">
        {kicker}
      </p>
      <h2
        id={id}
        className="mt-1 font-display text-4xl text-brand-2 md:text-5xl dark:text-foreground"
      >
        {title}
      </h2>
    </div>
  );
}

function ContactCard({
  icon,
  title,
  text,
  color,
}: {
  icon: string;
  title: string;
  text: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-[2rem] border border-border bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      <p
        aria-hidden
        className={`grid size-12 shrink-0 place-items-center rounded-full text-xl shadow-md ${color}`}
      >
        {icon}
      </p>
      <div className="min-w-0">
        <p className="font-display text-lg leading-tight">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
    </div>
  );
}

function HomeSkeleton() {
  return (
    <div className="hero-texture min-h-svh pt-28">
      <div className="mx-auto flex max-w-5xl items-end justify-center gap-6 px-4">
        <div className="skeleton hidden aspect-square w-48 rounded-full md:block" />
        <div className="skeleton aspect-square w-64 rounded-full md:w-80" />
        <div className="skeleton hidden aspect-square w-48 rounded-full md:block" />
      </div>
      <div className="mx-auto mt-12 max-w-xl space-y-4 px-4">
        <div className="skeleton mx-auto h-6 w-48" />
        <div className="skeleton h-14 w-full" />
      </div>
    </div>
  );
}
