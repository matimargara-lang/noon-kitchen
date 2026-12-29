import type { ReactNode } from "react";

/** Título principal: uno por pantalla. */
export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="font-title text-4xl font-extrabold tracking-tight text-balance lining-nums sm:text-5xl">
      {children}
    </h1>
  );
}
