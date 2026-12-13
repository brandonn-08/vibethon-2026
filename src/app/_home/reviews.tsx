import type { CSSProperties } from "react";
import type { Review } from "@/db";
import { Drip, Fruit } from "./fruits";

const AVATAR = ["bg-brand", "bg-sky", "bg-cherry", "bg-caramel", "bg-brand-2"];

/** Logo «G» de Google (para señalar la procedencia de las reseñas). */
function GoogleG({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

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
          🍦
        </span>
        <p className="min-w-0 leading-tight">
          <span className="block truncate font-semibold">{review.author}</span>
          <span className="text-xs text-muted">
            Reseña en Google{review.whenLabel ? ` · ${review.whenLabel}` : ""}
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
export function Reviews({ reviews, reviewsUrl }: { reviews: Review[]; reviewsUrl: string }) {
  const REVIEWS = reviews;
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
        {reviewsUrl ? (
          <a
            href={reviewsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-4 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full bg-surface px-5 py-2 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
          <GoogleG className="size-5" />
          <span className="text-sm font-semibold text-brand-2 dark:text-foreground">
            Reseñas reales de Google
          </span>
          <span className="text-sm font-bold text-brand transition group-hover:translate-x-0.5 dark:text-brand-3">
            Léelas →
          </span>
          </a>
        ) : (
          <p className="group mt-4 inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full bg-surface px-5 py-2 shadow-sm">
            <GoogleG className="size-5" />
            <span className="text-sm font-semibold text-brand-2 dark:text-foreground">
              Reseñas reales de Google
            </span>
          </p>
        )}
      </div>
      <div
        role="group"
        aria-label="Recorrer reseñas"
        tabIndex={0}
        className="marquee edge-fade mt-10 pb-20 focus-visible:overflow-x-auto focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset"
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
