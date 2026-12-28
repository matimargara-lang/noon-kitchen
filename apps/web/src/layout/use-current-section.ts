import { useSyncExternalStore } from "react";
import { SECTIONS, type SectionId } from "./sections.js";

/** Altura de la pantalla, de 0 a 1, que una sección tiene que pasar para ser la actual. */
const READING_LINE = 0.4;

/** Qué sección de la portada se está mirando, o `null` si es otra parte. */
export function useCurrentSection(): SectionId | null {
  return useSyncExternalStore(subscribe, findCurrentSection);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("scroll", onChange, { passive: true });
  window.addEventListener("resize", onChange);
  return () => {
    window.removeEventListener("scroll", onChange);
    window.removeEventListener("resize", onChange);
  };
}

function findCurrentSection(): SectionId | null {
  const places = SECTIONS.flatMap(({ id }) => {
    const element = document.getElementById(id);
    return element ? [{ id, box: element.getBoundingClientRect() }] : [];
  });
  // En una pantalla alta, las últimas secciones entran juntas: gana la que se pidió en la barra.
  const requested = places.find(({ id }) => window.location.hash === `#${id}`);
  if (requested && requested.box.top >= 0 && requested.box.bottom <= window.innerHeight + 1) {
    return requested.id;
  }
  const line = window.innerHeight * READING_LINE;
  return places.findLast(({ box }) => box.top < line)?.id ?? null;
}
