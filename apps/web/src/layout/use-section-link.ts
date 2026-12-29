import { useEffect, type MouseEvent } from "react";
import { useLocation, type LinkProps } from "react-router";
import type { SectionId } from "./sections.js";

/** Propiedades de un enlace a una parte de la portada. Si ya se está ahí, la página baja de a poco. */
export function useSectionLink(): (id: SectionId) => LinkProps {
  const { pathname, search, key } = useLocation();
  const isHome = pathname === "/";

  // React Router ya movió la página: lo próximo, como volver a otra pantalla, no tiene que animarse.
  useEffect(() => setScrollBehavior("auto"), [key]);

  return (id) => ({
    // En la portada se conserva lo que ya se eligió, como el día.
    to: { pathname: "/", search: isHome ? search : "", hash: id },
    viewTransition: !isHome,
    onClick: (event) => {
      const isCalm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (isHome && !isCalm && !opensElsewhere(event)) setScrollBehavior("smooth");
    },
  });
}

function setScrollBehavior(behavior: ScrollBehavior): void {
  document.documentElement.style.scrollBehavior = behavior;
}

/** Con Ctrl, Cmd o Mayúsculas el enlace se abre en otra pestaña o ventana. */
function opensElsewhere(event: MouseEvent): boolean {
  return event.ctrlKey || event.metaKey || event.shiftKey;
}
