import { useId, type MouseEvent } from "react";
import { Link } from "react-router";
import { CartLink } from "../purchase/CartLink.js";
import { useSession } from "../session/session-context.js";
import { Logo } from "./Logo.js";
import { SectionLinks } from "./SectionLinks.js";
import { SessionMenu } from "./SessionMenu.js";
import { STAFF_LINKS, StaffLinks } from "./StaffLinks.js";
import { useIsScrolled } from "./use-is-scrolled.js";

/** Barra fija con la marca, las secciones y las opciones de cada persona. */
export function Header() {
  const { session } = useSession();
  const panelId = useId();
  const isScrolled = useIsScrolled();
  const staffLinks = session.status === "signed-in" ? STAFF_LINKS[session.user.role] : undefined;
  // Al bajar se apoya en el borde de arriba: si quedara flotando, asomaría contenido por encima.
  const placement = isScrolled ? "-translate-y-3 rounded-b-3xl shadow-lg" : "rounded-3xl";

  return (
    // El encabezado es más alto que la barra: lo transparente no tiene que tapar los clics de abajo.
    <header className="pointer-events-none sticky top-0 z-20 mx-auto w-[min(72.5rem,91%)] py-3">
      <div
        className={`pointer-events-auto relative flex min-h-16 items-center justify-between gap-3 bg-tray py-2 pr-3 pl-4 text-page motion-safe:transition-[translate,border-radius,box-shadow] sm:pl-6 [&_:focus-visible]:outline-gold ${placement}`}
      >
        <Link to="/" viewTransition className="shrink-0 rounded-xl">
          <Logo />
        </Link>
        <div className="ml-auto xl:order-last xl:ml-0">
          <CartLink />
        </div>
        <button
          type="button"
          popoverTarget={panelId}
          aria-label="Más opciones"
          className="grid size-11 place-items-center rounded-2xl hover:bg-tray-light xl:hidden"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 stroke-current stroke-2">
            <path d="M4 8h16M4 16h16" strokeLinecap="round" />
          </svg>
        </button>
        {/* En pantallas chicas es un popover: el navegador lo cierra con Escape o al tocar afuera. */}
        <div
          id={panelId}
          popover="auto"
          onClick={closeAfterNavigating}
          className="fixed inset-x-[4.5%] top-22 w-auto flex-col rounded-3xl bg-tray p-3 text-page shadow-xl open:flex xl:static xl:flex xl:flex-1 xl:flex-row xl:items-center xl:overflow-visible xl:p-0 xl:shadow-none"
        >
          <nav aria-label="Principal" className="flex flex-col xl:mx-auto xl:flex-row">
            {staffLinks ? <StaffLinks links={staffLinks} /> : <SectionLinks />}
          </nav>
          <SessionMenu />
        </div>
      </div>
    </header>
  );
}

function closeAfterNavigating(event: MouseEvent<HTMLElement>): void {
  if (event.target instanceof Element && event.target.closest("a")) {
    event.currentTarget.hidePopover();
  }
}
