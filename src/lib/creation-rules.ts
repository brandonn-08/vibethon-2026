/*
 * Reglas y tipos compartidos (cliente y servidor) del «código de creación» y del
 * seguimiento del pedido. La lógica con base de datos vive en `creations.ts`.
 */
import type { KitchenStatus } from "@/db/schema";

/** Días que un código sigue sirviendo en caja. */
export const CREATION_TTL_DAYS = 7;
/** Sin letras ni números que se confundan al dictarlos (0/O, 1/I/L). */
export const CREATION_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CREATION_PREFIX = "ROS-";

/** Límites del constructor: 3 bolas como `ice-cream-builder.tsx`; cada topping va una vez (hay 5). */
export const CREATION_LIMITS = { scoops: 3, toppings: 6, lines: 10 } as const;

/**
 * Acepta lo que el cajero escriba o escanee: «ros7k2m», «ROS-7K2M», «7K2M»
 * o la URL completa «https://…/creacion/ROS-7K2M». Devuelve «ROS-7K2M» o null.
 */
export function normalizeCreationCode(input: string): string | null {
  const parts = input.trim().toUpperCase().split(/[/?#&=]/).reverse();
  for (const part of parts) {
    const body = part.replace(/[\s-]/g, "").replace(/^ROS/, "");
    if (body.length === 4 && [...body].every((ch) => CREATION_ALPHABET.includes(ch))) return `${CREATION_PREFIX}${body}`;
  }
  return null;
}

export type CreationLine = { productId: number; quantity: number };

/** Estado público de un pedido pagado (sin montos ni datos del cliente). */
export type OrderTracking = {
  /** Número de factura: lo que el cliente ve como «Pedido #028». */
  orderNumber: number;
  status: KitchenStatus | "anulado";
  paidAt: Date;
  updatedAt: Date;
  items: { name: string; quantity: number }[];
  trackToken: string;
};

export type PublicCreation = {
  code: string;
  name: string;
  createdAt: Date;
  expiresAt: Date;
  expired: boolean;
  lines: {
    productId: number;
    name: string;
    kind: string; // categories.kind: base | sabor | topping
    quantity: number;
    unitPriceCents: number; // sin IVA, precio ACTUAL del catálogo
    lineTotalWithIvaCents: number;
  }[];
  subtotalCents: number;
  ivaRateBp: number;
  ivaCents: number;
  totalCents: number;
  /** Hoy se puede preparar (productos activos y stock suficiente). */
  available: boolean;
  /** Si no, por qué: nombres de lo que falta o ya no se vende. */
  missing: string[];
  /** Ya se cobró en caja: estado del pedido para mostrar el seguimiento en vivo. */
  order: OrderTracking | null;
};

export const KITCHEN_STEPS: { status: KitchenStatus; label: string }[] = [
  { status: "en_preparacion", label: "Preparando tu helado" },
  { status: "listo", label: "¡Listo para retirar!" },
  { status: "entregado", label: "Entregado" },
];
