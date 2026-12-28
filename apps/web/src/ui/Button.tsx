import type { ComponentProps } from "react";

type ButtonVariant = "primary" | "secondary" | "text";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: "min-h-12 rounded-full bg-ink px-5 text-white enabled:hover:bg-ink-light",
  secondary: "min-h-12 rounded-full border-2 border-ink px-5 enabled:hover:bg-quiet",
  text: "min-h-11 underline underline-offset-4 enabled:hover:decoration-2",
};

/** Sin `className`: el aspecto se elige con `variant`, y el lugar y el ancho los da quien lo contiene. */
interface ButtonProps extends Omit<ComponentProps<"button">, "className"> {
  /** `primary` para la acción principal, `text` para las que se repiten en una lista. */
  variant?: ButtonVariant;
}

/** Botón de toda la web. Para ir a otra pantalla se usa `TextLink`. */
export function Button({ variant = "primary", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`font-bold disabled:opacity-50 ${VARIANT_STYLES[variant]}`}
      {...props}
    />
  );
}
