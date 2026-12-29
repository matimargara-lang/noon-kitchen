import {
  getShopDate,
  getTotal,
  type CounterMenu,
  type CounterSale,
  type CounterSaleInput,
  type PaymentMethod,
} from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import {
  DATABASE,
  type Database,
  type DatabaseReader,
  type Transaction,
} from "../../../shared/database/index.js";
import { StockService } from "../../catalog/index.js";
import { PurchasePaymentsService } from "../purchases/purchase-payments.service.js";
import { counterSaleLines, counterSales } from "./counter-sales.schema.js";

/** Ventas de mostrador, con el mismo stock que la web (RN-17). */
@Injectable()
export class CounterSalesService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly stockService: StockService,
    private readonly purchasePaymentsService: PurchasePaymentsService,
  ) {}

  /** Los platos de hoy y cuántas viandas se pueden vender de cada uno. */
  async findMenu(now: Date): Promise<CounterMenu> {
    const date = getShopDate(now);
    const dishes = await this.stockService.findDay(date, now);
    return {
      date,
      dishes: dishes.map(({ dailyDishId, name, price, available }) => ({
        dailyDishId,
        name,
        price,
        available,
      })),
    };
  }

  /**
   * Registra una venta de hoy (RF-43). Repetirla con el mismo id no vende de nuevo: si se cortó la
   * conexión, quien vende puede tocar el botón otra vez sin miedo. Si en el medio la cambió, se le
   * avisa: nunca se confirma algo distinto de lo que quedó registrado.
   */
  async register(sellerId: string, input: CounterSaleInput, now: Date): Promise<CounterSale> {
    // Una compra web vencida pudo pagarse a último momento: se pregunta antes de vender sus viandas.
    await this.purchasePaymentsService.settleExpired(now);

    return this.database.transaction(async (transaction) => {
      const [created] = await transaction
        .insert(counterSales)
        .values({
          id: input.id,
          userId: sellerId,
          paymentMethod: input.paymentMethod,
          createdAt: now,
        })
        .onConflictDoNothing()
        .returning({ id: counterSales.id });
      if (created) await this.saveLines(transaction, input, now);

      const lines = await findLines(transaction, input.id);
      if (!isSameSale(lines, input)) {
        throw new ConflictException(
          "Esta venta ya se había registrado, pero con otros platos u otro medio de pago. Vaciala y empezá otra solo por lo que falte.",
        );
      }
      return { total: getTotal(lines) };
    });
  }

  private async saveLines(
    transaction: Transaction,
    { id, meals }: CounterSaleInput,
    now: Date,
  ): Promise<void> {
    const date = getShopDate(now);
    const wanted = {
      seller: "counter" as const,
      meals: meals.map((meal) => ({ ...meal, date })),
    };
    const prices = await this.stockService.takeMeals(transaction, wanted, now);
    await transaction.insert(counterSaleLines).values(
      meals.map(({ dailyDishId, quantity }) => {
        const unitPrice = prices.get(dailyDishId);
        if (unitPrice === undefined) throw new Error("El catálogo no informó un precio.");
        return { saleId: id, dailyDishId, quantity, unitPrice };
      }),
    );
  }
}

interface SavedLine {
  dailyDishId: string;
  quantity: number;
  paymentMethod: PaymentMethod;
}

function isSameSale(lines: SavedLine[], { meals, paymentMethod }: CounterSaleInput): boolean {
  const quantities = new Map(meals.map((meal) => [meal.dailyDishId, meal.quantity]));
  return (
    lines.length === meals.length &&
    lines.every(
      (line) =>
        line.paymentMethod === paymentMethod && quantities.get(line.dailyDishId) === line.quantity,
    )
  );
}

async function findLines(source: DatabaseReader, saleId: string) {
  return source
    .select({
      dailyDishId: counterSaleLines.dailyDishId,
      price: counterSaleLines.unitPrice,
      quantity: counterSaleLines.quantity,
      paymentMethod: counterSales.paymentMethod,
    })
    .from(counterSaleLines)
    .innerJoin(counterSales, eq(counterSales.id, counterSaleLines.saleId))
    .where(eq(counterSaleLines.saleId, saleId));
}
