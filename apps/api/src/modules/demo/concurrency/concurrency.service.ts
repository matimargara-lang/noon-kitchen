import type { ConcurrencyAttempt, ConcurrencyResult, PurchaseInput } from "@noon-kitchen/contracts";
import { ConflictException, HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { gt } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { GuestAccounts } from "../../identity/index.js";
import { PurchasePaymentsService, PurchasesService } from "../../orders/index.js";
import { PurchasePayer } from "../purchase-payer.js";
import { concurrencyRuns } from "./concurrency-runs.schema.js";
import { LastMealService, TEST_NOW } from "./last-meal.service.js";

const BUYER_COUNT = 20;
const MS_PER_MINUTE = 60_000;
/** Entre todos los visitantes: cada prueba son 20 compras, y la base publicada es de un plan gratis. */
const MAX_RUNS_PER_MINUTE = 4;

interface Buyer {
  number: number;
  userId: string;
}

/** Prueba en vivo de que la última vianda se vende una sola vez (RF-84). */
@Injectable()
export class ConcurrencyService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly guestAccounts: GuestAccounts,
    private readonly lastMealService: LastMealService,
    private readonly purchasePayer: PurchasePayer,
    private readonly purchasePaymentsService: PurchasePaymentsService,
    private readonly purchasesService: PurchasesService,
  ) {}

  /** Lanza las compras a la vez y las devuelve en el orden en que tuvieron respuesta. */
  async run(now: Date): Promise<ConcurrencyResult> {
    const runNumber = await this.startRun(now);
    const { dishName, purchase } = await this.lastMealService.publish(runNumber);
    // Las cuentas se crean antes: así, en la carrera solo se miden las compras.
    const buyers = await this.createBuyers();

    const attempts = await Promise.all(buyers.map((buyer) => this.buy(buyer, purchase)));
    return { dishName, attempts: attempts.toSorted((a, b) => a.milliseconds - b.milliseconds) };
  }

  private async startRun(now: Date): Promise<number> {
    const aMinuteAgo = new Date(now.getTime() - MS_PER_MINUTE);
    const recentRuns = await this.database.$count(
      concurrencyRuns,
      gt(concurrencyRuns.createdAt, aMinuteAgo),
    );
    if (recentRuns >= MAX_RUNS_PER_MINUTE) {
      throw new HttpException("Hubo demasiadas pruebas.", HttpStatus.TOO_MANY_REQUESTS);
    }
    const [run] = await this.database
      .insert(concurrencyRuns)
      .values({ createdAt: now })
      .returning({ id: concurrencyRuns.id });
    if (!run) throw new Error("La base no devolvió la prueba creada.");
    return run.id;
  }

  private async createBuyers(): Promise<Buyer[]> {
    const numbers = Array.from({ length: BUYER_COUNT }, (_, index) => index + 1);
    return Promise.all(
      numbers.map(async (number) => ({
        number,
        userId: await this.guestAccounts.create({ name: `Persona ${number}`, role: "customer" }),
      })),
    );
  }

  private async buy(
    { number, userId }: Buyer,
    purchase: PurchaseInput,
  ): Promise<ConcurrencyAttempt> {
    const startedAt = performance.now();
    const reserved = await nullIfRejected(this.purchasesService.create(userId, purchase, TEST_NOW));
    const milliseconds = Math.round(performance.now() - startedAt);
    if (reserved === null) return { buyer: number, isConfirmed: false, milliseconds };

    await nullIfRejected(this.purchasePayer.pay({ userId, purchaseId: reserved.id }, TEST_NOW));
    // No alcanza con que nada haya fallado: se mira cómo quedó la compra.
    const { status } = await this.purchasePaymentsService.findOwn(userId, reserved.id, TEST_NOW);
    return { buyer: number, isConfirmed: status === "paid", milliseconds };
  }
}

/** Un choque es un resultado esperable de la prueba. Cualquier otro error, no. */
async function nullIfRejected<Result>(action: Promise<Result>): Promise<Result | null> {
  try {
    return await action;
  } catch (error: unknown) {
    if (error instanceof ConflictException) return null;
    throw error;
  }
}
