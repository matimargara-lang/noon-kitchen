import type { ReactNode } from "react";
import { Link, type To } from "react-router";
import { getButtonStyle } from "./button-style.js";

/** Enlace con aspecto de botón, para el paso principal de una pantalla. */
export function ButtonLink({ to, children }: { to: To; children: ReactNode }) {
  return (
    <Link to={to} className={`inline-block content-center ${getButtonStyle("primary")}`}>
      {children}
    </Link>
  );
}
