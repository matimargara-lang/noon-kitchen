import { pickupOrderSchema, type PickupOrder } from "@noon-kitchen/contracts";
import { sendAndRead, sendJson } from "../api/send-json.js";

export async function findPickupOrder(code: string): Promise<PickupOrder> {
  return sendAndRead(
    {
      method: "GET",
      path: `pickups/${code}`,
      messages: {
        404: "No hay ningún pedido con ese código. Pedile al cliente que lo lea de nuevo.",
      },
    },
    pickupOrderSchema,
  );
}

export async function deliverOrder(code: string): Promise<void> {
  await sendJson({ method: "POST", path: `pickups/${code}/delivery` });
}
