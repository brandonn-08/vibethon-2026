/**
 * Mapa ilustrado del local (SVG propio, sin servicios externos: las bases prohíben
 * consumir APIs externas). Dibuja el cruce de calles de la dirección guardada en Ajustes
 * («Av. A y Av. B, Ciudad, Provincia») y un pin con el nombre del local. El SVG se recorta
 * (slice) según el tamaño de la tarjeta: los textos van dentro de x 60–540, y 60–380.
 */
export function MapCard({ name, address }: { name: string; address: string }) {
  const [corner = "", ...rest] = address.split(",").map((s) => s.trim());
  const [streetA = corner, streetB = ""] = corner.split(/\s+y\s+/i);
  const city = rest.join(", ");

  return (
    <svg
      viewBox="0 0 600 440"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Mapa ilustrado: ${name}, ${address}`}
      className="absolute inset-0 size-full"
    >
      {/* Manzanas */}
      <rect width="600" height="440" className="fill-surface-2" />
      {[
        [20, 20, 200, 120], [20, 280, 200, 140], [380, 20, 200, 120], [380, 280, 200, 140],
        [20, 160, 80, 80], [500, 160, 80, 80],
      ].map(([x, y, w, h], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx="18" className="fill-surface" />
      ))}
      {/* Parque */}
      <rect x="400" y="300" width="160" height="100" rx="22" className="fill-[var(--brand-sky)]" opacity=".25" />
      {[[440, 335], [480, 360], [520, 330]].map(([cx, cy], i) => (
        <circle key={i} cx={cx} cy={cy} r="13" className="fill-[var(--brand-sky)]" opacity=".55" />
      ))}
      {/* Calles secundarias */}
      <path d="M120 0v440M480 0v440M0 80h600M0 360h600" className="stroke-white dark:stroke-background" strokeWidth="14" />
      {/* Avenidas del cruce */}
      <path d="M0 200h600" className="stroke-white dark:stroke-background" strokeWidth="44" />
      <path d="M300 0v440" className="stroke-white dark:stroke-background" strokeWidth="44" />
      <path d="M0 200h600M300 0v440" className="stroke-border" strokeWidth="2" strokeDasharray="12 12" />
      {streetA && (
        <text x="530" y="206" textAnchor="end" className="fill-muted text-[15px] font-semibold">
          {streetA}
        </text>
      )}
      {streetB && (
        <text x="306" y="372" transform="rotate(-90 306 372)" className="fill-muted text-[15px] font-semibold">
          {streetB}
        </text>
      )}
      {city && (
        <text x="72" y="118" className="fill-brand-2 text-[16px] font-bold dark:fill-foreground">
          {city}
        </text>
      )}
      {/* Pin del local en la esquina */}
      <g transform="translate(330 170)">
        <ellipse cx="0" cy="36" rx="22" ry="7" className="fill-brand-2" opacity=".2" />
        <path d="M0 34C-18 10-28-2-28-18a28 28 0 0 1 56 0c0 16-10 28-28 52z" className="fill-brand" />
        <circle cy="-18" r="11" className="fill-white" />
        <g transform="translate(18 -78)">
          <rect x="0" y="0" width={Math.max(120, name.length * 13 + 32)} height="40" rx="20" className="fill-white dark:fill-surface" />
          <text x="16" y="26" className="fill-brand-2 text-[17px] font-bold dark:fill-foreground">
            🍦 {name}
          </text>
        </g>
      </g>
    </svg>
  );
}
