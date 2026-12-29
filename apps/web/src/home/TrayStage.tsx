import type { Tray } from "@noon-kitchen/tray-3d";
import { useEffect, useRef, useState } from "react";
import "./hero.css";

/** Bandeja 3D de la portada, con platos de ejemplo. Cambia cuando se elige otro día. */
export function TrayStage({ menu }: { menu: number }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<Tray>(null);
  const menuRef = useRef(menu);
  const [canDrag, setCanDrag] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    const stage = stageRef.current;
    if (!frame || !stage) return;

    // El lienzo no lo crea React: al liberar la placa de video queda inservible, y cada montaje necesita uno nuevo.
    const canvas = document.createElement("canvas");
    canvas.className = "tray-canvas";
    frame.prepend(canvas);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let isMounted = true;

    async function openTray(stage: HTMLElement): Promise<void> {
      try {
        // Se descarga aparte y después de las letras: en una red lenta, el texto va primero.
        await document.fonts.ready;
        const { createTray } = await import("@noon-kitchen/tray-3d");
        if (!isMounted) return;
        const tray = createTray(canvas, stage, { still });
        trayRef.current = tray;
        await tray.open(menuRef.current);
        if (isMounted) setCanDrag(!still);
      } catch (error: unknown) {
        // Es un adorno: si el navegador no puede con el 3D, la portada sigue sirviendo.
        if (isMounted) console.warn("No se pudo mostrar la bandeja.", error);
      }
    }
    void openTray(stage);

    return () => {
      isMounted = false;
      trayRef.current?.dispose();
      trayRef.current = null;
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    if (menuRef.current === menu) return;
    menuRef.current = menu;
    trayRef.current?.change(menu);
  }, [menu]);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className="relative -mx-[4.9vw] mt-1 h-[min(60vw,21rem)] min-[50rem]:absolute min-[50rem]:top-0 min-[50rem]:right-0 min-[50rem]:bottom-15 min-[50rem]:mx-0 min-[50rem]:mt-0 min-[50rem]:h-auto min-[50rem]:w-[56%]"
    >
      <div
        ref={stageRef}
        className={`absolute inset-0 touch-pan-y ${canDrag ? "cursor-grab active:cursor-grabbing" : ""}`}
      />
      {canDrag && (
        <p className="pointer-events-none absolute inset-x-0 -bottom-10 flex items-center justify-center gap-2 text-sm font-semibold min-[50rem]:-bottom-4">
          <svg viewBox="0 0 24 24" className="w-5 fill-none stroke-current stroke-2">
            <path d="M3 12a9 5 0 1 1 5 4.5M3 7v5h5" />
          </svg>
          Arrastrá para girar
        </p>
      )}
    </div>
  );
}
