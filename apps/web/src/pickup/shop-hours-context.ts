import type { ShopHours } from "@noon-kitchen/contracts";
import { createContext, useContext } from "react";

interface ShopHoursContextValue {
  /** `null` mientras no se sabe: se muestra el texto sin la hora, nunca una inventada. */
  hours: ShopHours | null;
  /** Vuelve a pedirlo, después de cambiarlo. */
  refresh: () => Promise<void>;
}

export const ShopHoursContext = createContext<ShopHoursContextValue | null>(null);

/** El horario de retiro, desde cualquier componente. */
export function useShopHours(): ShopHoursContextValue {
  const value = useContext(ShopHoursContext);
  if (!value) throw new Error("useShopHours se usa dentro de <ShopHoursProvider>.");
  return value;
}
