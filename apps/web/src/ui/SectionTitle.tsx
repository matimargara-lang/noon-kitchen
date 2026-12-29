import type { ReactNode } from "react";

interface SectionTitleProps {
  /** `large` para las secciones de la portada. */
  size?: "medium" | "large";
  children: ReactNode;
}

/** Título de una parte de la pantalla. Empieza en mayúscula aunque sea una fecha. */
export function SectionTitle({ size = "medium", children }: SectionTitleProps) {
  const sizeStyle = size === "large" ? "text-4xl sm:text-5xl" : "text-2xl";
  return (
    <h2
      className={`font-title font-extrabold tracking-tight text-balance lining-nums first-letter:uppercase ${sizeStyle}`}
    >
      {children}
    </h2>
  );
}
