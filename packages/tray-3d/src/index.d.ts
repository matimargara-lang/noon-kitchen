export interface TrayOptions {
  /** Muestra la bandeja quieta y sin arrastre, para quien pidió menos movimiento. */
  still?: boolean;
}

export interface Tray {
  /** Carga lo necesario y hace entrar la bandeja. Falla si el navegador no puede dibujar en 3D. */
  open: (menu: number) => Promise<void>;
  /** Saca la bandeja y entra otra. Hay tres menús de ejemplo: cualquier número se reparte entre ellos. */
  change: (menu: number) => void;
  /** Libera la placa de video. Después, el `canvas` no se puede volver a usar. */
  dispose: () => void;
}

/** Bandeja 3D de la portada. `stage` marca dónde va y recibe el arrastre; `canvas` puede ser más grande. */
export function createTray(
  canvas: HTMLCanvasElement,
  stage: HTMLElement,
  options?: TrayOptions,
): Tray;
