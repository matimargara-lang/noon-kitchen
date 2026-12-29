import { useEffect, useEffectEvent, useRef } from "react";
import { useLocation, useNavigationType } from "react-router";

/**
 * Al llegar desde otra pantalla a una sección de la portada, el menú todavía está cargando.
 * Cuando aparece ocupa más lugar y empuja lo de abajo: esto vuelve a la sección que se pidió.
 */
export function useKeepRequestedSection(isMenuReady: boolean): void {
  const { hash } = useLocation();
  const navigationType = useNavigationType();
  const landingScroll = useRef<number>(null);

  const returnToSection = useEffectEvent(() => {
    // Con el botón «atrás» manda la posición anterior; si la persona ya se movió, manda ella.
    if (navigationType === "POP" || window.scrollY !== landingScroll.current) return;
    document.getElementById(hash.slice(1))?.scrollIntoView();
  });

  useEffect(() => {
    if (isMenuReady) returnToSection();
    else landingScroll.current = window.scrollY;
  }, [isMenuReady]);
}
