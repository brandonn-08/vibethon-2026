import { flavorColor, flavorOf } from "@/lib/flavors";

// Ilustraciones de interfaz compartidas por el menú y el constructor.
// La base queda a y=20 y la parte superior a y=-31 para encajar con los toppings.
export function Scoop({ name, shadow = true }: { name: string; shadow?: boolean }) {
  const flavor = flavorOf(name);
  return (
    <g>
      {shadow && <ellipse cy="17" rx="25" ry="5" fill="#2B1406" opacity=".22" style={{ filter: "blur(2px)" }} />}
      {flavor ? (
        <image href={`/scoops/${flavor.key}.webp`} x="-31" y="-34" width="62" height="59" />
      ) : (
        <path fill={flavorColor(name)} d="M-27 9C-34-10-19-31 0-30S33-14 27 10Q34 21 18 17Q12 21 5 18Q-2 22-10 17Q-18 21-23 16Q-33 18-27 9Z" />
      )}
    </g>
  );
}
