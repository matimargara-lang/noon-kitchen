import { useSyncExternalStore } from "react";

const SCROLL_THRESHOLD_PX = 8;

/** Si la página ya se desplazó hacia abajo. */
export function useIsScrolled(): boolean {
  return useSyncExternalStore(subscribe, () => window.scrollY > SCROLL_THRESHOLD_PX);
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("scroll", onChange, { passive: true });
  return () => window.removeEventListener("scroll", onChange);
}
