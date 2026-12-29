import type { RefObject } from "react";

/** Primer enlace de la página: con teclado, evita recorrer toda la barra en cada pantalla. */
export function SkipLink({ mainRef }: { mainRef: RefObject<HTMLElement | null> }) {
  return (
    <a
      href="#contenido"
      onClick={(event) => {
        // Sin cambiar la dirección: ahí puede haber un dato, como el del enlace para la contraseña.
        event.preventDefault();
        mainRef.current?.focus();
      }}
      className="fixed top-3 left-3 z-30 -translate-y-24 rounded-full bg-page px-5 py-3 font-bold shadow-lg focus:translate-y-0"
    >
      Saltar al contenido
    </a>
  );
}
