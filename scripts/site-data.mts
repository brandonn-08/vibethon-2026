/*
 * Datos reales del local que el sitio público lee DESDE LA BASE (tabla `settings` y
 * `reviews`). Viven en scripts (no en la app) y se cargan con:
 *   npm run db:seed        → al recargar todo
 *   npm run db:site-data   → solo agrega lo que falte, sin pisar lo editado en el panel
 * Después se editan desde el panel: Ajustes (datos del local) y Reseñas.
 */

/** Datos de contacto y redes del local (fuentes: Instagram, Facebook y Google Maps). */
export const STORE_SETTINGS: Record<string, string> = {
  iva_rate_bp: "1500", // 15 % (tarifa general vigente en Ecuador)
  store_name: "Rosinelda",
  store_tagline: "Heladería · Frutería · Cafetería",
  store_since: "1988",
  store_ruc: "1091234567001", // ficticio (comprobantes de demostración)
  store_address: "Av. Mariano Acosta y Av. Teodoro Gómez, Ibarra, Imbabura",
  store_phone: "+593 99 257 9079",
  store_whatsapp: "+593 99 257 9079",
  store_email: "artisanrosinelda@gmail.com",
  store_hours: "Lunes a domingo · 9:00 – 19:00",
  store_instagram: "https://www.instagram.com/rosinelda_ec",
  store_facebook: "https://www.facebook.com/rosineldaec/",
  store_reviews_url: "https://www.google.com/maps/search/?api=1&query=Helader%C3%ADa%20Rosinelda%2C%20Ibarra",
};

/**
 * ⚠️ SOLO RESEÑAS REALES, copiadas tal cual del perfil de Google Maps de La Rosinelda el
 * 11 dic 2026, con las estrellas que cada cliente puso. Nunca inventar reseñas.
 * Las bases prohíben datos de personas reales: el autor va anónimo («Cliente de Google»).
 */
export const REVIEWS: { author: string; stars: number; text: string; whenLabel?: string }[] = [
  { author: "Cliente de Google", stars: 5, text: "Helados de paila, muy tradicionales y una atención increible", whenLabel: "hace 3 meses" },
  { author: "Cliente de Google", stars: 5, text: "Los mejores helados naturales de ibarra" },
  { author: "Cliente de Google", stars: 5, text: "Simplemente me encanta. Siempre mantienen el mismo sabor y calidad..", whenLabel: "hace una semana" },
  { author: "Cliente de Google", stars: 4, text: "El servicio esta muy bien y la atención es muy amable y aquí es muy delicioso los sabores que puedes encontrar", whenLabel: "hace 6 días" },
  { author: "Cliente de Google", stars: 5, text: "Exquisito sabor de los helados de Paila mezclados con crema, queso y frutas" },
  { author: "Cliente de Google", stars: 5, text: "Excelente servicio y muy buenos productos para disfrutar en familia", whenLabel: "hace 6 días" },
  { author: "Cliente de Google", stars: 5, text: "La mejor torta 3 leches que he probado 🤤🤤 atención amable y rápida!" },
  { author: "Cliente de Google", stars: 5, text: "La atención es muy buena el lugar es agradable y en cuánto a los helados tienen una buena gama de sabores para elegir" },
  { author: "Cliente de Google", stars: 4, text: "Muy buenos helados de frutas, los de tres sabores los mejores.", whenLabel: "hace 7 meses" },
  { author: "Cliente de Google", stars: 5, text: "Excelente, su variedad de helado me encanta y bueno ya es también un lugar clásico para mi." },
  { author: "Cliente de Google", stars: 5, text: "Muy buena experiencia y sabores únicos y deliciosos", whenLabel: "hace 6 días" },
  { author: "Cliente de Google", stars: 5, text: "Deliciosos helados y postres para disfrutar en familia y precios accesibles" },
];
