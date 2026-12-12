import type { CSSProperties } from "react";
import { GOOGLE_RATING, REVIEWS, type Review } from "@/lib/reviews";
import { Drip, Fruit } from "./fruits";

const AVATAR = ["bg-brand", "bg-sky", "bg-cherry", "bg-caramel", "bg-brand-2"];

function Stars({
  value,
  className = "size-5",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className="inline-flex gap-0.5"
      role="img"
      aria-label={`${value} de 5 estrellas`}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className={`${className} ${i <= value ? "text-brand-3" : "text-border"}`}
          aria-hidden
        >
          <path
            fill="currentColor"
            d="M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96L12 2.5z"
          />
        </svg>
      ))}
    </span>
  );
}

function ReviewCard({
  review,
  index,
  hidden,
}: {
  review: Review;
  index: number;
  hidden?: boolean;
}) {
  return (
    <li
      aria-hidden={hidden || undefined}
      className={`mr-6 flex w-[min(80vw,340px)] shrink-0 flex-col rounded-[2rem] border border-border bg-surface p-6 shadow-lg shadow-brand/5 ${
        index % 2 ? "rotate-1" : "-rotate-1"
      } ${hidden ? "marquee-dup" : ""}`}
    >
      <div className="flex items-center justify-between gap-3">
        <Stars value={review.stars} />
        <span
          aria-hidden
          className="font-display text-5xl leading-none text-brand/25 dark:text-brand-3/30"
        >
          “
        </span>
      </div>
      <blockquote className="mt-2 line-clamp-6 flex-1 text-foreground/90">
        {review.text}
      </blockquote>
      <div className="mt-5 flex items-center gap-3">
        <span
          aria-hidden
          className={`grid size-10 shrink-0 place-items-center rounded-full font-bold text-white ${AVATAR[index % AVATAR.length]}`}
        >
          {review.name.trim().charAt(0).toUpperCase()}
        </span>
        <p className="min-w-0 leading-tight">
          <span className="block truncate font-semibold">{review.name}</span>
          <span className="text-xs text-muted">
            Reseña en Google{review.when ? ` · ${review.when}` : ""}
          </span>
        </p>
      </div>
    </li>
  );
}

/**
 * Cinta de reseñas reales: se desliza sola de derecha a izquierda y se detiene con el
 * mouse encima o al tocarla (CSS puro, ver `.marquee` en globals.css). Se renderiza dos
 * veces la lista para que el bucle no tenga saltos; la copia queda oculta a lectores de pantalla.
 */
export function Reviews() {
  if (REVIEWS.length === 0) return null;
  // Con pocas reseñas, se repiten para que la cinta llene pantallas anchas.
  const base =
    REVIEWS.length >= 6
      ? REVIEWS
      : Array.from(
          { length: Math.ceil(6 / REVIEWS.length) },
          () => REVIEWS,
        ).flat();

  return (
    <section
      id="resenas"
      className="relative scroll-mt-16 overflow-x-clip bg-surface-2"
      aria-labelledby="resenas-title"
    >
      <Drip className="text-brand-2" />
      <Fruit
        name="fresa"
        size={56}
        depth={0}
        className="top-16 left-[6%] hidden md:block"
        float={{ dur: 7, tilt: 10 }}
      />
      <Fruit
        name="mora"
        size={34}
        depth={0}
        className="right-[9%] bottom-16"
        float={{ dur: 5.5 }}
      />
      <div className="mx-auto max-w-6xl px-4 pt-6 text-center">
        <p className="font-display text-xl text-brand dark:text-brand-3">
          No lo decimos nosotros…
        </p>
        <h2
          id="resenas-title"
          className="mt-1 font-display text-4xl text-brand-2 md:text-5xl dark:text-foreground"
        >
          ¡Lo dicen nuestros clientes!
        </h2>
        {GOOGLE_RATING && (
          <p className="mt-4 inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full bg-surface px-5 py-2 shadow-sm">
            <span className="font-display text-2xl text-brand-2 tabular-nums dark:text-brand-3">
              {GOOGLE_RATING.average.toFixed(1).replace(".", ",")}
            </span>
            <Stars
              value={Math.round(GOOGLE_RATING.average)}
              className="size-4"
            />
            <span className="text-sm text-muted">
              {GOOGLE_RATING.count} reseñas en Google
            </span>
          </p>
        )}
      </div>
      <div
        className="marquee edge-fade mt-10 pb-20"
        style={{ "--marquee-dur": `${base.length * 7}s` } as CSSProperties}
      >
        <ul
          className="marquee-track flex w-max py-4"
          aria-label="Reseñas de clientes"
        >
          {base.map((r, i) => (
            <ReviewCard
              key={`a${i}`}
              review={r}
              index={i}
              hidden={i >= REVIEWS.length}
            />
          ))}
          {base.map((r, i) => (
            <ReviewCard key={`b${i}`} review={r} index={i} hidden />
          ))}
        </ul>
      </div>
    </section>
  );
}
