/**
 * Reseñas de clientes que se muestran en la cinta «Lo dicen nuestros clientes» del sitio.
 *
 * ⚠️ SOLO RESEÑAS REALES, copiadas tal cual del perfil de Google Maps de La Rosinelda
 * (u otra fuente pública verificable), con el nombre como aparece allí (nombre + inicial
 * del apellido) y las estrellas que el cliente puso. Nunca inventar reseñas: engaña a los
 * clientes y el jurado puede comprobarlo.
 *
 * Si la lista está vacía, la sección no aparece en el sitio.
 * Las bases prohíben consumir APIs externas, por eso se cargan aquí a mano y no en vivo.
 */
export type Review = {
  /** Como aparece en Google: «María P.» */
  name: string;
  stars: 4 | 5;
  text: string;
  /** Opcional: «hace 2 meses», «2025». */
  when?: string;
};

// Copiadas del perfil de Google Maps de Rosinelda (Ibarra) el 11 dic 2026, con las estrellas
// que cada cliente puso (leídas de la ficha). Texto sin cambios; nombre + inicial del apellido.
export const REVIEWS: Review[] = [
  { name: "Steve A.", stars: 5, text: "Helados de paila, muy tradicionales y una atención increible", when: "hace 3 meses" },
  { name: "Ivan G.", stars: 5, text: "Los mejores helados naturales de ibarra" },
  { name: "Sania O.", stars: 5, text: "Simplemente me encanta. Siempre mantienen el mismo sabor y calidad..", when: "hace una semana" },
  { name: "David P.", stars: 4, text: "El servicio esta muy bien y la atención es muy amable y aquí es muy delicioso los sabores que puedes encontrar", when: "hace 6 días" },
  { name: "Christian C.", stars: 5, text: "Exquisito sabor de los helados de Paila mezclados con crema, queso y frutas" },
  { name: "Geovanny M.", stars: 5, text: "Excelente servicio y muy buenos productos para disfrutar en familia", when: "hace 6 días" },
  { name: "Mariuxi Q.", stars: 5, text: "La mejor torta 3 leches que he probado 🤤🤤 atención amable y rápida!" },
  { name: "Andrés I.", stars: 5, text: "La atención es muy buena el lugar es agradable y en cuánto a los helados tienen una buena gama de sabores para elegir" },
  { name: "Santiago L.", stars: 4, text: "Muy buenos helados de frutas, los de tres sabores los mejores.", when: "hace 7 meses" },
  { name: "Mauricio G.", stars: 5, text: "Excelente, su variedad de helado me encanta y bueno ya es también un lugar clásico para mi." },
  { name: "Andres Q.", stars: 5, text: "Muy buena experiencia y sabores únicos y deliciosos", when: "hace 6 días" },
  { name: "Paúl N.", stars: 5, text: "Deliciosos helados y postres para disfrutar en familia y precios accesibles" },
];

/**
 * Enlace a la ficha de Google Maps donde están todas las reseñas. La insignia de la
 * sección no muestra promedio ni total a propósito (pedido del cliente): resalta que las
 * opiniones son reales y lleva a leerlas.
 */
export const GOOGLE_REVIEWS_URL =
  "https://www.google.com/maps/search/?api=1&query=Helader%C3%ADa%20Rosinelda%2C%20Ibarra";
