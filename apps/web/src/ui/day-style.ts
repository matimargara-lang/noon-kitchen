interface DayState {
  isSelected: boolean;
  /** Un día sin nada para mostrar se ve apagado, aunque se pueda elegir. */
  isMuted: boolean;
}

/** Aspecto de un día para elegir. Lo comparten el calendario de los clientes y el del administrador. */
export function getDayStyle({ isSelected, isMuted }: DayState): string {
  const shape = "rounded-[1.1rem] py-3 text-center sm:py-4";
  if (isSelected) return `${shape} bg-ink text-page`;
  return `${shape} ${isMuted ? "text-muted hover:bg-gold/60" : "hover:bg-gold"}`;
}
