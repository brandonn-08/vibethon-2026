"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * Carrusel horizontal sin barra de desplazamiento: avanza solo, se puede deslizar con
 * el dedo (scroll-snap nativo), tiene flechas y puntos, y se detiene mientras el mouse
 * está encima, al tocarlo o con el foco del teclado dentro. Cada hijo es una diapositiva.
 */
export function Carousel({
  label,
  children,
  interval = 6000,
  widthClassName = "[--slide:88%]",
}: {
  label: string;
  children: ReactNode;
  interval?: number;
  /** Clases que definen `--slide` (ancho de cada diapositiva), p. ej. `[--slide:88%] md:[--slide:900px]`. */
  widthClassName?: string;
}) {
  const slides = Children.toArray(children);
  const n = slides.length;
  const trackRef = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const frame = useRef(0);

  const goTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      const slide = track?.children[((i % n) + n) % n] as
        HTMLElement | undefined;
      if (!track || !slide) return;
      const reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      track.scrollTo({
        left: slide.offsetLeft - (track.clientWidth - slide.clientWidth) / 2,
        behavior: reduce ? "auto" : "smooth",
      });
    },
    [n],
  );

  // La diapositiva activa es la más cercana al centro (sirve al deslizar a mano también).
  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track) return;
      const center = track.scrollLeft + track.clientWidth / 2;
      let best = 0;
      let bestDist = Infinity;
      Array.from(track.children).forEach((el, i) => {
        const s = el as HTMLElement;
        const dist = Math.abs(s.offsetLeft + s.clientWidth / 2 - center);
        if (dist < bestDist) [best, bestDist] = [i, dist];
      });
      setActive(best);
    });
  };
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // Avance automático: espera un intervalo completo después de cada cambio (también los manuales).
  useEffect(() => {
    if (n < 2 || paused) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => goTo(active + 1), interval);
    return () => clearTimeout(t);
  }, [active, paused, n, interval, goTo]);

  const arrow = (dir: -1 | 1) => (
    <button
      type="button"
      onClick={() => goTo(active + dir)}
      aria-label={dir < 0 ? "Anterior" : "Siguiente"}
      className="grid size-11 shrink-0 place-items-center rounded-full bg-surface text-brand shadow-lg transition hover:scale-110 dark:text-brand-3"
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
          d={dir < 0 ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

  return (
    <div
      className={widthClassName}
      aria-roledescription="carrusel"
      aria-label={label}
      onPointerEnter={(e) => e.pointerType === "mouse" && setPaused(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setPaused(false)}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setPaused(false)
      }
    >
      <ul
        ref={trackRef}
        onScroll={onScroll}
        className="edge-fade relative flex snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain py-6 [scrollbar-width:none] before:w-[max(0px,calc((100%-var(--slide))/2-1.5rem))] before:shrink-0 before:content-[''] after:w-[max(0px,calc((100%-var(--slide))/2-1.5rem))] after:shrink-0 after:content-[''] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((slide, i) => (
          <li
            key={i}
            aria-roledescription="diapositiva"
            aria-label={`${i + 1} de ${n}`}
            className="w-[var(--slide)] shrink-0 snap-center"
          >
            {slide}
          </li>
        ))}
      </ul>
      {n > 1 && (
        <div className="mt-4 flex items-center justify-center gap-2 sm:gap-4">
          {arrow(-1)}
          <div className="flex" role="group" aria-label="Elegir diapositiva">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={i === active}
                aria-label={`Ir a la ${i + 1} de ${n}`}
                onClick={() => goTo(i)}
                className="group grid size-11 place-items-center rounded-full"
              >
                <span
                  className={`h-2.5 rounded-full transition-all ${
                    i === active
                      ? "w-7 bg-brand dark:bg-brand-3"
                      : "w-2.5 bg-brand/30 group-hover:bg-brand/60"
                  }`}
                />
              </button>
            ))}
          </div>
          {arrow(1)}
        </div>
      )}
    </div>
  );
}
