import { Link } from "react-router";

/** Aviso de todas las pantallas de la demo (RF-85). */
export function DemoBanner() {
  return (
    // Por encima del sol de la portada, que sube hasta el borde.
    <aside
      aria-label="Aviso de la demo"
      className="relative z-10 flex flex-wrap items-center justify-center gap-x-4 bg-ink px-[4.5%] text-center text-sm text-page [&_:focus-visible]:outline-gold"
    >
      <p>Demo: no cargues datos reales.</p>
      <Link
        to="/demo"
        viewTransition
        className="min-h-11 content-center font-bold text-gold underline underline-offset-4 hover:decoration-2 sm:min-h-9"
      >
        Elegir un rol
      </Link>
    </aside>
  );
}
