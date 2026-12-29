import { Link, type LinkProps } from "react-router";
import { getButtonStyle } from "./button-style.js";

/** Enlace con aspecto de botón, para el paso principal de una pantalla. */
export function ButtonLink(props: Omit<LinkProps, "className">) {
  return <Link {...props} className={`inline-block content-center ${getButtonStyle("primary")}`} />;
}
