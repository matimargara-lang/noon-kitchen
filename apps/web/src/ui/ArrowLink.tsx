import { Link, useLocation, type To } from "react-router";

const ARROW_PATHS = { previous: "m14.5 6-6 6 6 6", next: "m9.5 6 6 6-6 6" };

interface ArrowLinkProps {
  label: string;
  direction: keyof typeof ARROW_PATHS;
  /** A dónde lleva, o `null` si para ese lado no hay nada. */
  to: To | null;
}

/** Flecha para pasar a la semana o al día de al lado. Sin destino queda apagada, pero no desaparece: quien usa el teclado perdería su lugar. */
export function ArrowLink({ label, direction, to }: ArrowLinkProps) {
  const currentLocation = useLocation();

  return (
    <Link
      to={to ?? currentLocation}
      preventScrollReset
      aria-label={label}
      aria-disabled={to === null}
      className="grid size-11 place-items-center rounded-full bg-gold-light hover:bg-gold aria-disabled:pointer-events-none aria-disabled:opacity-40"
    >
      <svg
        viewBox="0 0 24 24"
        aria-hidden="true"
        className="size-6 fill-none stroke-current stroke-[2.2]"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={ARROW_PATHS[direction]} />
      </svg>
    </Link>
  );
}
