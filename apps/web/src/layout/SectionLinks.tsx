import { Link, useLocation } from "react-router";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";
import { SECTIONS } from "./sections.js";
import { useCurrentSection } from "./use-current-section.js";

/** Enlaces a las partes de la portada. */
export function SectionLinks() {
  const { pathname, search } = useLocation();
  const currentSection = useCurrentSection();
  const isHome = pathname === "/";

  return SECTIONS.map(({ id, label }) => (
    <Link
      key={id}
      // En la portada se conserva lo que ya se eligió, como el día.
      to={{ pathname: "/", search: isHome ? search : "", hash: id }}
      aria-current={isHome && id === currentSection ? "true" : undefined}
      className={BAR_ITEM_STYLE}
    >
      {label}
    </Link>
  ));
}
