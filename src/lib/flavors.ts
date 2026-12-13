// Colores de ilustración de cada sabor y apodo para nombrar la creación (no son colores de interfaz).
export const FLAVORS: { key: string; color: string; nick: string }[] = [
  { key: "vainilla", color: "#F6E7B8", nick: "Nube de vainilla" },
  { key: "chocolate", color: "#6B3E26", nick: "Volcán de chocolate" },
  { key: "fresa", color: "#F49AB8", nick: "Fresa enamorada" },
  { key: "mora", color: "#7A2150", nick: "Mora andina" },
  { key: "taxo", color: "#F7C948", nick: "Taxo tropical" },
  { key: "guan", color: "#F3F0E4", nick: "Guanábana cremosa" },
  { key: "coco", color: "#FFFDF7", nick: "Coco playero" },
  { key: "ron", color: "#C49A6C", nick: "Ron pasas de la casa" },
];
export const flavorOf = (name: string) => FLAVORS.find((f) => name.toLowerCase().includes(f.key));
export const flavorColor = (name: string) => flavorOf(name)?.color ?? "#F2C6D6";
