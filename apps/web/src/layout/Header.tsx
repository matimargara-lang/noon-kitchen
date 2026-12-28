import { Link } from "react-router";
import { SessionMenu } from "../session/SessionMenu.js";
import { Logo } from "./Logo.js";
import { useIsScrolled } from "./use-is-scrolled.js";

/** Barra fija con la marca y las opciones de cada persona. */
export function Header() {
  const isScrolled = useIsScrolled();
  // Al bajar se apoya en el borde de arriba: si quedara flotando, asomaría contenido por encima.
  const placement = isScrolled ? "-translate-y-3 rounded-b-3xl shadow-lg" : "rounded-3xl";

  return (
    // El encabezado es más alto que la barra: lo transparente no tiene que tapar los clics de abajo.
    <header className="pointer-events-none sticky top-0 z-10 py-3">
      <div
        className={`pointer-events-auto relative flex min-h-16 items-center justify-between gap-3 bg-tray py-2 pr-3 pl-4 text-page motion-safe:transition-all sm:pl-6 [&_:focus-visible]:outline-gold ${placement}`}
      >
        <Link to="/" className="shrink-0 rounded-xl">
          <Logo />
        </Link>
        <SessionMenu />
      </div>
    </header>
  );
}
