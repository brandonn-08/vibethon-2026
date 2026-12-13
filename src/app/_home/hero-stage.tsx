"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { ProductImage } from "@/components/product-image";
import { Fruit, type FruitName } from "./fruits";

export type HeroItem = {
  id: number;
  name: string;
  imageUrl: string;
  price: string;
};

// Frutas que acompañan a cada producto (se repiten en ciclo).
const COMPANIONS: [FruitName, FruitName][] = [
  ["fresa", "mora"],
  ["cereza", "kiwi"],
  ["frambuesa", "mora"],
  ["kiwi", "fresa"],
  ["mora", "cereza"],
  ["frambuesa", "naranja"],
];

const AUTOPLAY_MS = 5000;

/** Distancia circular del item i al activo, en el rango [-n/2, n/2]. */
function offsetOf(i: number, active: number, n: number) {
  let o = (i - active) % n;
  if (o > n / 2) o -= n;
  if (o < -n / 2) o += n;
  return o;
}

/**
 * Escenario del hero: productos en arco que entran desde los lados, flotan,
 * giran como carrusel y reaccionan al puntero (paralaje por capas).
 */
export function HeroStage({
  items,
  children,
}: {
  items: HeroItem[];
  children: ReactNode;
}) {
  const n = items.length;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const rootRef = useRef<HTMLElement>(null);

  const go = useCallback(
    (dir: number) => setActive((a) => (a + dir + n) % n),
    [n],
  );

  // Carrusel automático (se pausa con el puntero encima, con foco o con "reducir movimiento").
  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(t);
  }, [n, paused, go]);

  // Paralaje: solo con mouse; escribe variables CSS sin re-renderizar.
  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    rootRef.current.style.setProperty(
      "--mx",
      (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3),
    );
    rootRef.current.style.setProperty(
      "--my",
      (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3),
    );
  };
  const onPointerLeave = () => {
    rootRef.current?.style.setProperty("--mx", "0");
    rootRef.current?.style.setProperty("--my", "0");
    setPaused(false);
  };

  // Deslizar con el dedo (celular): horizontal cambia de producto; el gesto
  // vertical sigue siendo scroll normal de la página (touch-action: pan-y).
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swiped = useRef(false);
  const onSwipeStart = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse") return;
    swipe.current = { x: e.clientX, y: e.clientY };
    swiped.current = false;
  };
  const onSwipeEnd = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      swiped.current = true;
      go(dx < 0 ? 1 : -1);
    }
  };

  const current = items[active];

  return (
    <section
      ref={rootRef}
      onPointerMove={onPointerMove}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={onPointerLeave}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carrusel"
      aria-label="Productos destacados"
      className="hero-texture relative isolate overflow-hidden pt-24 md:pt-28 [--disc:min(64vw,300px)] [--drop:26px] [--gap:min(60vw,290px)] md:[--disc:clamp(230px,23vw,360px)] md:[--drop:54px] [@media(min-width:1024px)_and_(max-height:800px)]:[--disc:clamp(180px,calc((100vh_-_400px)_*_0.83),320px)] [@media(min-width:1024px)_and_(max-height:800px)]:[--drop:38px] [@media(min-width:1024px)_and_(max-height:800px)]:pt-24 md:[--gap:clamp(200px,24vw,390px)]"
    >
      {/* Cúpulas de color */}
      <div
        aria-hidden
        className="hero-dome -z-10 top-[calc(6rem+var(--disc)*1.08)] h-[130%] w-[230%] bg-[var(--dome-2)] md:top-[44%] md:w-[175%]"
        style={{ animationDelay: "-5s" }}
      />
      <div
        aria-hidden
        className="hero-dome -z-10 top-[calc(6rem+var(--disc)*1.24)] h-[130%] w-[210%] bg-[var(--dome-1)] md:top-[50%] md:w-[160%]"
      />

      {/* Frutas sueltas del fondo (más paralaje = más cerca) */}
      <Fruit
        name="naranja"
        blur
        size={90}
        depth={-40}
        className="top-28 left-[4%] hidden md:block"
        enter={{ x: "-30vw", r: "-90deg", delay: 500 }}
        float={{ dur: 9 }}
      />
      <Fruit
        name="mora"
        blur
        size={46}
        depth={-30}
        className="top-40 right-[8%]"
        enter={{ x: "30vw", r: "120deg", delay: 650 }}
        float={{ dur: 7, delay: 1 }}
      />
      <Fruit
        name="mora"
        size={34}
        depth={35}
        className="top-[38%] left-[12%] hidden md:block"
        enter={{ y: "-40vh", delay: 800 }}
        float={{ dur: 5.5 }}
      />
      <Fruit
        name="cereza"
        size={70}
        depth={45}
        className="top-[30%] right-[3%] hidden lg:block"
        enter={{ x: "40vw", r: "60deg", delay: 900 }}
        float={{ dur: 8, tilt: 14 }}
      />

      {/* Escenario con los productos en arco */}
      <div
        className="relative mx-auto h-[calc(var(--disc)*1.32)] [@media(min-width:1024px)_and_(max-height:800px)]:h-[calc(var(--disc)*1.2)] max-w-[1600px] touch-pan-y select-none"
        aria-live="polite"
        onPointerDown={onSwipeStart}
        onPointerUp={onSwipeEnd}
        onPointerCancel={() => (swipe.current = null)}
      >
        {items.map((item, i) => {
          const o = offsetOf(i, active, n);
          const d = Math.abs(o);
          const visible = d <= 2;
          const [front, back] = COMPANIONS[i % COMPANIONS.length];
          const slot: CSSProperties = {
            transform: `translateX(calc(-50% + ${o} * var(--gap))) translateY(calc(${d} * var(--drop) + ${d > 1 ? 1 : 0} * var(--drop))) scale(${1 - d * 0.17})`,
            zIndex: 10 - d,
            opacity: visible ? 1 : 0,
            filter: d === 0 ? "none" : `saturate(${1 - d * 0.12})`,
            pointerEvents: visible ? "auto" : "none",
          };
          const enter = {
            "--from-x": o < 0 ? "-75vw" : o > 0 ? "75vw" : "0",
            "--from-y": o === 0 ? "45vh" : "12vh",
            "--from-r": `${o * -28}deg`,
            "--delay": `${120 + d * 160}ms`,
          } as CSSProperties;
          const float = {
            "--float-dur": `${6 + (i % 3)}s`,
            "--float-delay": `${-i * 1.3}s`,
            "--float": "-10px",
            "--tilt": `${i % 2 ? 1.5 : -1.5}deg`,
          } as CSSProperties;

          return (
            <div
              key={item.id}
              className="arc-slot absolute top-0 left-1/2 size-[var(--disc)]"
              style={slot}
              aria-hidden={!visible}
            >
              <div className="hero-enter size-full" style={enter}>
                <div className="float relative size-full" style={float}>
                  <Fruit
                    name={back}
                    size={56}
                    depth={-18}
                    className="-top-[6%] right-[4%] -z-10 scale-110"
                    float={{ dur: 7, delay: -i }}
                  />
                  <button
                    type="button"
                    tabIndex={d === 0 ? 0 : -1}
                    onClick={() =>
                      swiped.current
                        ? (swiped.current = false)
                        : d === 0
                        ? document
                            .getElementById(`p-${item.id}`)
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            })
                        : setActive(i)
                    }
                    className="relative block size-full cursor-pointer overflow-hidden rounded-full border-[6px] border-white bg-white shadow-[0_25px_50px_-12px_rgba(92,48,13,.45)] transition-transform duration-300 hover:scale-[1.03] md:border-8"
                    aria-label={
                      d === 0
                        ? `Ver ${item.name} en el menú`
                        : `Mostrar ${item.name}`
                    }
                  >
                    <ProductImage
                      src={item.imageUrl}
                      alt=""
                      framed
                      priority={d <= 1}
                      sizes="(max-width: 768px) 64vw, 24vw"
                    />
                  </button>
                  <Fruit
                    name={front}
                    size={72}
                    depth={28}
                    className="bottom-[2%] -left-[8%] z-10"
                    float={{ dur: 5, delay: -i * 0.7, tilt: 12 }}
                  />
                  {/* Etiqueta con nombre y precio (solo el producto central) */}
                  <div
                    className={`absolute -bottom-5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full bg-white px-4 py-1.5 text-center shadow-lg transition-all duration-500 dark:bg-surface ${
                      d === 0 ? "opacity-100" : "translate-y-2 opacity-0"
                    }`}
                  >
                    <span className="font-display text-base text-brand-2 md:text-lg dark:text-brand-3">
                      {item.name}
                    </span>
                    <span className="ml-2 text-sm font-bold text-brand tabular-nums dark:text-brand-3">
                      {item.price}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        <p className="sr-only">Producto destacado: {current?.name}</p>
      </div>

      {/* Controles del carrusel */}
      {n > 1 && (
        <div className="relative z-20 mt-10 flex items-center justify-center gap-1 sm:gap-3 md:mt-6 [@media(min-width:1024px)_and_(max-height:800px)]:mt-1">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="Producto anterior"
            className="grid size-11 place-items-center rounded-full bg-white/90 text-brand shadow-lg transition hover:scale-110 hover:bg-white"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              aria-hidden
            >
              <path
                d="M15 5l-7 7 7 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <div
            className="flex min-w-0 overflow-x-auto overscroll-x-contain px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            role="group"
            aria-label="Elegir producto"
          >
            {items.map((it, i) => (
              <button
                key={it.id}
                type="button"
                aria-pressed={i === active}
                aria-label={it.name}
                onClick={() => setActive(i)}
                className="group grid size-8 shrink-0 place-items-center rounded-full sm:size-11"
              >
                <span
                  className={`h-2.5 rounded-full transition-all ${i === active ? "w-7 bg-white" : "w-2.5 bg-white/50 group-hover:bg-white/80"}`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="Producto siguiente"
            className="grid size-11 place-items-center rounded-full bg-white/90 text-brand shadow-lg transition hover:scale-110 hover:bg-white"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-5"
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              aria-hidden
            >
              <path
                d="M9 5l7 7-7 7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Texto principal sobre la cúpula (lo arma el servidor) */}
      <div className="relative z-10">{children}</div>
    </section>
  );
}
