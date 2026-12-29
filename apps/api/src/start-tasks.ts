import { Logger, type INestApplicationContext } from "@nestjs/common";
import { PickupsService, PurchasePaymentsService } from "./modules/orders/index.js";

const TASK_INTERVAL_MS = 60_000;

/**
 * Resuelve cada minuto lo que quedó pendiente (D-16). La llama solo `main.ts`: los tests piden
 * cada tarea cuando la necesitan, y en Vercel la dispara `vercel.json` por `/api/tasks`.
 */
export function startTasks(app: INestApplicationContext): void {
  const logger = new Logger("Tareas");
  const purchasePaymentsService = app.get(PurchasePaymentsService);
  const pickupsService = app.get(PickupsService);
  let isRunning = false;

  async function runTasks(): Promise<void> {
    // Si la vuelta anterior tarda más de un minuto, no se le suma otra encima.
    if (isRunning) return;
    isRunning = true;
    const now = new Date();
    // Una que falla no frena a la otra.
    const results = await Promise.allSettled([
      purchasePaymentsService.settlePending(now),
      pickupsService.markNotPickedUp(now),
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
