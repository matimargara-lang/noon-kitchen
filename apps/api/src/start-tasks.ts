import { Logger, type INestApplicationContext } from "@nestjs/common";
import {
  PickupsService,
  PurchasePaymentsService,
  RemindersService,
  ShopFailuresService,
} from "./modules/orders/index.js";

const TASK_INTERVAL_MS = 60_000;

/**
 * Resuelve cada minuto lo que quedó pendiente (D-16). La llama solo `main.ts`: los tests piden
 * cada tarea cuando la necesitan, y en Vercel la dispara `vercel.json` por `/api/tasks`.
 */
export function startTasks(app: INestApplicationContext): void {
  const logger = new Logger("Tareas");
  const purchasePaymentsService = app.get(PurchasePaymentsService);
  const pickupsService = app.get(PickupsService);
  const remindersService = app.get(RemindersService);
  const shopFailuresService = app.get(ShopFailuresService);
  let isRunning = false;

  async function runTasks(): Promise<void> {
    // Si la vuelta anterior tarda más de un minuto, no se le suma otra encima.
    if (isRunning) return;
    isRunning = true;
    const now = new Date();
    // Una que falla no frena a las otras.
    const results = await Promise.allSettled([
      purchasePaymentsService.settlePending(now),
      pickupsService.markNotPickedUp(now),
      remindersService.sendDue(now),
      shopFailuresService.settle(now),
    ]);
    for (const result of results) {
      if (result.status === "rejected") {
        logger.error("Falló una tarea. Se repite en un minuto.", result.reason);
      }
    }
    isRunning = false;
  }

  // `unref`: el reloj solo no mantiene encendida la aplicación cuando se la apaga.
  setInterval(() => void runTasks(), TASK_INTERVAL_MS).unref();
}
