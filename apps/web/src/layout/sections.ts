/** Partes de la portada a las que se llega desde la barra. El `id` es también el ancla. */
export const SECTIONS = [
  { id: "menu", label: "Menú semanal" },
  { id: "como-funciona", label: "Cómo funciona" },
  { id: "local", label: "El local" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];
