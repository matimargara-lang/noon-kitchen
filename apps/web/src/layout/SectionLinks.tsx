import { Link, useLocation } from "react-router";
import { BAR_ITEM_STYLE } from "./bar-item-style.js";
import { SECTIONS } from "./sections.js";
import { useCurrentSection } from "./use-current-section.js";
import { useSectionLink } from "./use-section-link.js";

/** Enlaces a las partes de la portada. */
export function SectionLinks() {
  const { pathname } = useLocation();
  const currentSection = useCurrentSection();
  const getLinkProps = useSectionLink();

  return SECTIONS.map(({ id, label }) => (
    <Link
      key={id}
      {...getLinkProps(id)}
      aria-current={pathname === "/" && id === currentSection ? "true" : undefined}
      className={BAR_ITEM_STYLE}
    >
      {label}
    </Link>
  ));
}
