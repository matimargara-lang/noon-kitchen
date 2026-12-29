import { useEffect, useRef, type RefObject } from "react";
import { useLocation } from "react-router";

/**
 * Al cambiar de pantalla lleva el foco al contenido, como cuando el navegador carga una página.
 * Sin esto, con teclado se sigue en la barra y un lector de pantalla no se entera del cambio.
 */
export function useFocusOnNavigation(mainRef: RefObject<HTMLElement | null>): void {
  const { pathname } = useLocation();
  const lastPathname = useRef(pathname);

  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    // Una pantalla con un campo principal, como la del mostrador, ya puso el foco ahí.
    if (mainRef.current?.contains(document.activeElement)) return;
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname, mainRef]);
}
