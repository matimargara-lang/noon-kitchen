import { getSlotTimes, type PickupSettings } from "@noon-kitchen/contracts";

/** Lee el formulario de los turnos. Todavía sin validar: puede faltar algo. */
export function readPickupForm(form: FormData): Record<keyof PickupSettings, unknown> {
  return {
    opensAt: form.get("opensAt"),
    closesAt: form.get("closesAt"),
    slotMinutes: Number(form.get("slotMinutes")),
    slotCapacity: Number(form.get("slotCapacity")),
  };
}

/** Cuenta qué significa una configuración: «14 turnos por día…». */
export function describeSlots(settings: PickupSettings): string {
  const times = getSlotTimes(settings);
  const orderCount = times.length * settings.slotCapacity;
  const orders = orderCount === 1 ? "1 pedido" : `hasta ${orderCount} pedidos`;
  if (times.length === 1) return `1 turno por día, a las ${times[0]}: ${orders}.`;
  return `${times.length} turnos por día, el primero a las ${times[0]} y el último a las ${times.at(-1)}: ${orders}.`;
}
