import { useEffect, useRef } from "react";

interface ChangeMessagesProps {
  /** Qué salió bien. */
  notice: string | null;
  /** Qué salió mal. */
  problem: string | null;
}

/** Resultado del último cambio. Los lectores de pantalla lo anuncian solos. */
export function ChangeMessages({ notice, problem }: ChangeMessagesProps) {
  const messagesRef = useRef<HTMLDivElement>(null);
  const hasMessage = notice !== null || problem !== null;

  useEffect(() => {
    // Si el botón que se usó desapareció con el cambio, el foco queda en la nada: se trae hasta acá.
    if (hasMessage && document.activeElement === document.body) messagesRef.current?.focus();
  }, [hasMessage]);

  return (
    <div ref={messagesRef} tabIndex={-1} className="font-semibold outline-none">
      <p role="status" className="mt-4 text-success empty:hidden">
        {notice}
      </p>
      <p role="alert" className="mt-4 text-danger empty:hidden">
        {problem}
      </p>
    </div>
  );
}
