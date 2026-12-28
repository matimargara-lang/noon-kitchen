import { Outlet } from "react-router";

/** Ancho de lectura para todas las pantallas menos la portada, que ocupa todo. */
export function PageLayout() {
  return (
    <div className="mx-auto w-[min(48rem,91%)] pt-8 pb-20">
      <Outlet />
    </div>
  );
}
