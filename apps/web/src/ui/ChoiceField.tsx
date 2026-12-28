import type { ComponentProps, ReactNode } from "react";

interface ChoiceFieldProps extends Omit<ComponentProps<"input">, "className" | "type"> {
  /** `radio` para elegir una sola opción, `checkbox` para marcar varias. */
  type: "radio" | "checkbox";
  children: ReactNode;
}

/** Opción para marcar con su texto. Se puede tocar todo el renglón, no solo el cuadrito. */
export function ChoiceField({ children, ...inputProps }: ChoiceFieldProps) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input className="size-5 shrink-0 accent-ink" {...inputProps} />
      {children}
    </label>
  );
}
