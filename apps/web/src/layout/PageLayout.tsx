import { Outlet } from "react-router";

interface PageLayoutProps {
  /** `reading` para leer o completar un formulario; `wide` para trabajar con dos columnas. */
  width?: "reading" | "wide";
}

/** Ancho y márgenes de todas las pantallas menos la portada, que ocupa todo. */
export function PageLayout({ width = "reading" }: PageLayoutProps) {
  const widthStyle = width === "wide" ? "w-[min(72.5rem,91%)]" : "w-[min(48rem,91%)]";
  return (
    <div className={`mx-auto pt-8 pb-20 ${widthStyle}`}>
      <Outlet />
    </div>
  );
}
