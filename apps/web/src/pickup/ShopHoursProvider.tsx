import type { ReactNode } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { fetchShopHours } from "./pickup-api.js";
import { ShopHoursContext } from "./shop-hours-context.js";

/** Pide el horario de retiro una sola vez y lo comparte: lo usan la portada y el pie (RF-15). */
export function ShopHoursProvider({ children }: { children: ReactNode }) {
  const { loaded, reload } = useLoaded(fetchShopHours);
  const hours = loaded.status === "ready" ? loaded.data : null;

  return <ShopHoursContext value={{ hours, refresh: reload }}>{children}</ShopHoursContext>;
}
