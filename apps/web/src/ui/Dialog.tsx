import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { SectionTitle } from "./SectionTitle.js";

interface DialogProps {
  title: string;
  /** Se pidió cerrar, por ejemplo con Escape. Quien lo usa decide si lo saca de la pantalla. */
  onCancel: () => void;
  children: ReactNode;
}

/**
 * Ventana sobre la pantalla actual. Está abierta mientras se muestre el componente.
 * El navegador deja el foco adentro y, al cerrarla, lo devuelve al botón que la abrió.
 */
export function Dialog({ title, onCancel, children }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Antes de que React la saque de la página: si no, el navegador ya no sabe a dónde devolver el foco.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      onClose={(event) => {
        // Si se insiste con Escape, el navegador la cierra aunque ya se haya decidido que no.
        const dialog = event.currentTarget;
        if (!dialog.open && dialog.isConnected) dialog.showModal();
      }}
      className="m-auto max-h-[92dvh] w-[min(36rem,94vw)] overscroll-contain rounded-3xl bg-gold-light p-5 text-ink backdrop:bg-ink/60 motion-safe:animate-appear motion-safe:backdrop:animate-appear sm:p-8"
    >
      <div id={titleId}>
        <SectionTitle>{title}</SectionTitle>
      </div>
      <div className="mt-5">{children}</div>
    </dialog>
  );
}
