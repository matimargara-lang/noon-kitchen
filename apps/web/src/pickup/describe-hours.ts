import type { ShopHours } from "@noon-kitchen/contracts";

/** El horario como se dice: «de 11:30 a 15». */
export function describeHours({ opensAt, closesAt }: ShopHours): string {
  return `de ${shorten(opensAt)} a ${shorten(closesAt)}`;
}

function shorten(time: string): string {
  return time.replace(/:00$/, "");
}
