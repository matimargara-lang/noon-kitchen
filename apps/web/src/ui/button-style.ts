export type ButtonVariant = "primary" | "secondary" | "text" | "icon";

const VARIANT_STYLES: Record<ButtonVariant, string> = {
  primary: "min-h-12 rounded-full bg-ink px-5 text-white not-disabled:hover:bg-ink-light",
  secondary: "min-h-12 rounded-full border-2 border-ink px-5 not-disabled:hover:bg-quiet",
  text: "min-h-11 underline underline-offset-4 not-disabled:hover:decoration-2",
  icon: "grid size-11 place-items-center rounded-full not-disabled:hover:bg-gold",
};

/** Aspecto compartido por `Button`, que hace algo, y `ButtonLink`, que lleva a otro lugar. */
export function getButtonStyle(variant: ButtonVariant): string {
  return `font-bold disabled:opacity-50 aria-disabled:cursor-default aria-disabled:opacity-50 ${VARIANT_STYLES[variant]}`;
}
