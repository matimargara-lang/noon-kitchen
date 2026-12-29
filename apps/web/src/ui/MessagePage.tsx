import type { ReactNode } from "react";
import { PageTitle } from "./PageTitle.js";

interface MessagePageProps {
  title: string;
  /** Qué se puede hacer a partir de acá. */
  children: ReactNode;
}

/** Pantalla que solo cuenta algo: que un enlace no sirve, o que algo salió bien. */
export function MessagePage({ title, children }: MessagePageProps) {
  return (
    // Suele reemplazar a un formulario: el foco viene acá para que un lector de pantalla la lea.
    <div ref={focusElement} tabIndex={-1} className="break-words outline-none">
      <title>{`${title} · Noon Kitchen`}</title>
      <PageTitle>{title}</PageTitle>
      <div className="mt-4 grid justify-items-start gap-2">{children}</div>
    </div>
  );
}

function focusElement(element: HTMLElement | null): void {
  element?.focus();
}
