import type { ComponentProps } from "react";
import { getButtonStyle, type ButtonVariant } from "./button-style.js";

/** Sin `className`: el aspecto se elige con `variant`, y el lugar y el ancho los da quien lo contiene. */
interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  /** `primary` para la acción principal, `text` o `icon` para las que se repiten en una lista. */
  variant?: ButtonVariant;
}

/** Botón de toda la web. Para ir a otro lugar se usa `ButtonLink` o `TextLink`. */
export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={getButtonStyle(variant)} {...props} />;
}
