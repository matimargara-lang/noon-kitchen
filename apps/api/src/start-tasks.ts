import { Logger, type INestApplicationContext } from "@nestjs/common";
import { PurchasePaymentsService } from "./modules/orders/index.js";

const TASK_INTERVAL_MS = 60_000;

/**
 * Resuelve cada minuto lo que quedó pendiente (D-16). La llama solo `main.ts`: los tests piden
 * cada tarea cuando la necesitan, y la versión publicada va a recibir el aviso desde afuera.
 */
export function startTasks(app: INestApplicationContext): void {
  const logger = new Logger("Tareas");
  const purchasePaymentsService = app.get(PurchasePaymentsService);
  let isRunning = false;

  async function runTasks(): Promise<void> {
    // Si la vuelta anterior tarda más de un minuto, no se le suma otra encima.
    if (isRunning) return;
    isRunning = true;
    try {
      await purchasePaymentsService.settlePending(new Date());
    } catch (error: unknown) {
      logger.error("Falló una vuelta de tareas. Se repite en un minuto.", error);
    } finally {
      isRunning = false;
    }
  }

  // `unref`: el reloj solo no mantiene encendida la aplicación cuando se la apaga.
  setInterval(() => void runTasks(), TASK_INTERVAL_MS).unref();
}
