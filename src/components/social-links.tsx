import type { ReactNode } from "react";

type Network = "instagram" | "facebook" | "tiktok" | "youtube" | "x";

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const ICONS: Record<Network, { label: string; svg: ReactNode }> = {
  instagram: {
    label: "Instagram",
    svg: (
      <g {...stroke}>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
      </g>
    ),
  },
  facebook: {
    label: "Facebook",
    svg: (
      <path
        {...stroke}
        d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"
      />
    ),
  },
  tiktok: {
    label: "TikTok",
    svg: (
      <path
        fill="currentColor"
        d="M16.6 2.5c.35 2.3 1.75 3.85 4.15 4.1v3.3a7.7 7.7 0 0 1-4.1-1.3v6.5a5.9 5.9 0 1 1-5.9-5.9c.27 0 .53.02.8.06v3.4a2.6 2.6 0 1 0 1.8 2.44V2.5h3.25z"
      />
    ),
  },
  youtube: {
    label: "YouTube",
    svg: (
      <g>
        <rect {...stroke} x="2" y="5" width="20" height="14" rx="4" />
        <path fill="currentColor" d="M10 9l5 3-5 3z" />
      </g>
    ),
  },
  x: {
    label: "X",
    svg: (
      <g {...stroke}>
        <path d="M4 4l11.7 16H20L8.3 4z" />
        <path d="M4 20l6.8-6.8M20 4l-6.6 6.6" />
      </g>
    ),
  },
};

/**
 * Íconos de las redes del local. Solo aparecen las redes que tienen un enlace en
 * Ajustes (si el local no tiene TikTok, no se muestra el ícono de TikTok).
 */
export function SocialLinks({
  links,
  className = "",
  itemClassName = "bg-brand text-white shadow-lg shadow-brand/30",
}: {
  links: Partial<Record<Network, string>>;
  className?: string;
  itemClassName?: string;
}) {
  const items = (Object.keys(ICONS) as Network[]).filter((n) =>
    links[n]?.trim(),
  );
  if (items.length === 0) return null;
  return (
    <ul
      className={`flex flex-wrap items-center gap-3 ${className}`}
      aria-label="Redes sociales"
    >
      {items.map((n) => (
        <li key={n}>
          <a
            href={links[n]}
            target="_blank"
            rel="noopener"
            aria-label={`${ICONS[n].label} (se abre en otra pestaña)`}
            title={ICONS[n].label}
            className={`grid size-12 place-items-center rounded-full transition hover:-translate-y-1 hover:brightness-110 ${itemClassName}`}
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
              {ICONS[n].svg}
            </svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
