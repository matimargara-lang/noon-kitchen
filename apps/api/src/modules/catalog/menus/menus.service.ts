import {
  formatLongDate,
  getDaysLeft,
  getServiceDays,
  type MenuInput,
  type MenuItemInput,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, gte, inArray, sql } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { dishes, dishPhotos } from "../dishes/dishes.schema.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";
import { TAKEN_MEALS, type TakenMeals } from "./taken-meals.js";

@Injectable()
export class MenusService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(TAKEN_MEALS) private readonly takenMeals: TakenMeals,
  ) {}

  /** Menú de esa semana. Si todavía no se empezó, un borrador vacío. */
  async find(monday: string): Promise<WeeklyMenu> {
    const [menu] = await this.database
      .select()
      .from(weeklyMenus)
      .where(eq(weeklyMenus.monday, monday));
    if (!menu) return { monday, publishedAt: null, items: [] };

    const items = await this.database
      .select({
        id: dailyDishes.id,
        date: dailyDishes.date,
        dishId: dailyDishes.dishId,
        price: dailyDishes.price,
        stock: dailyDishes.stock,
        isAvailable: dailyDishes.isAvailable,
      })
      .from(dailyDishes)
      .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
      .where(eq(dailyDishes.menuId, menu.id))
      .orderBy(asc(dailyDishes.date), asc(dishes.name));
    return { monday, publishedAt: menu.publishedAt?.toISOString() ?? null, items };
  }

  /**
   * Deja los días que quedan de esa semana con este contenido, sea un borrador o esté publicado.
   * Los que ya pasaron no se tocan (RN-36).
   */
  async save(monday: string, { items }: MenuInput, today: string): Promise<void> {
    checkWeekIsNotOver(monday, today);
    const serviceDays = new Set(getServiceDays(monday));
    if (!items.every((item) => serviceDays.has(item.date))) {
      throw new BadRequestException("Hay un plato en un día que no es de esa semana.");
    }
    if (items.some((item) => item.date < today)) {
      throw new BadRequestException("Hay un plato en un día que ya pasó. Actualizá la página.");
    }

    await this.database.transaction(async (transaction) => {
      // Crea la semana si no existe. Si existe, no cambia nada, pero la bloquea hasta terminar.
      const [menu] = await transaction
        .insert(weeklyMenus)
        .values({ monday })
        .onConflictDoUpdate({ target: weeklyMenus.monday, set: { monday } })
        .returning();
      if (!menu) throw new Error("La base no devolvió el menú guardado.");
      const current = await transaction
        .select({
          id: dailyDishes.id,
          date: dailyDishes.date,
          dishId: dailyDishes.dishId,
          name: dishes.name,
        })
        .from(dailyDishes)
        .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
        .where(eq(dailyDishes.menuId, menu.id))
        // Bloquea los platos en el mismo orden que una compra: nadie reserva mientras se cambian.
        .orderBy(asc(dailyDishes.id))
        .for("update", { of: dailyDishes });
      const editable = current.filter((item) => item.date >= today);
      const willBeEmpty = items.length === 0 && editable.length === current.length;
      if (menu.publishedAt && willBeEmpty) {
        throw new ConflictException("Un menú publicado necesita al menos un plato.");
      }
      await this.checkAddedDishes(transaction, menu, current, items);
      await this.checkTakenMeals(transaction, editable, items);

      const keptKeys = new Set(items.map((item) => keyOf(item)));
      const removedIds = editable.filter((item) => !keptKeys.has(keyOf(item))).map(({ id }) => id);
      await transaction.delete(dailyDishes).where(inArray(dailyDishes.id, removedIds));

      if (items.length === 0) return;
      // Los que ya estaban se actualizan y conservan su id: las reservas van a apuntar a él.
      await transaction
        .insert(dailyDishes)
        .values(items.map((item) => ({ ...item, menuId: menu.id })))
        .onConflictDoUpdate({
          target: [dailyDishes.date, dailyDishes.dishId],
          set: { price: sql`excluded.price`, stock: sql`excluded.stock` },
        });
    });
  }

  /** Publica el menú: desde ese momento los clientes lo ven (RN-26). */
  async publish(monday: string, today: string): Promise<void> {
    checkWeekIsNotOver(monday, today);
    await this.database.transaction(async (transaction) => {
      const [menu] = await transaction
        .select()
        .from(weeklyMenus)
        .where(eq(weeklyMenus.monday, monday))
        .for("update");
      if (menu?.publishedAt) throw new ConflictException("El menú de esa semana ya se publicó.");

      const offered = menu
        ? await transaction
            .select({ name: dishes.name, isActive: dishes.isActive, photoId: dishPhotos.id })
            .from(dailyDishes)
            .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
            .leftJoin(dishPhotos, eq(dishPhotos.dishId, dishes.id))
            .where(and(eq(dailyDishes.menuId, menu.id), gte(dailyDishes.date, today)))
        : [];
      if (!menu || offered.length === 0) {
        throw new ConflictException("Agregá al menos un plato para los días que quedan.");
      }
      // Pudo darse de baja después de guardar el borrador.
      const retired = offered.find((dish) => !dish.isActive);
      if (retired)
        throw new ConflictException(`«${retired.name}» está dado de baja. Sacalo del menú.`);
      checkHavePhoto(offered);

      await transaction
        .update(weeklyMenus)
        .set({ publishedAt: sql`now()` })
        .where(eq(weeklyMenus.id, menu.id));
    });
  }

  /** Lo reservado se cumple: el stock no baja de lo ocupado (RN-34) ni se saca un plato pedido (RN-35). */
  private async checkTakenMeals(
    transaction: Transaction,
    editable: { id: string; date: string; dishId: string; name: string }[],
    items: MenuItemInput[],
  ): Promise<void> {
    const taken = await this.takenMeals.count(
      transaction,
      editable.map((item) => item.id),
      new Date(),
    );
    const stockByKey = new Map(items.map((item) => [keyOf(item), item.stock]));
    for (const item of editable) {
      const count = taken.get(item.id);
      if (count === undefined) continue;
      const minimum = count.reserved + count.sold;
      const stock = stockByKey.get(keyOf(item));
      const day = formatLongDate(item.date);
      if (stock === undefined) {
        throw new ConflictException(
          `«${item.name}» ya tuvo pedidos o ventas para el ${day} y no se puede sacar. Para dejar de ofrecerlo, bajá su stock a ${Math.max(1, minimum)}.`,
        );
      }
      if (stock < minimum) {
        throw new ConflictException(
          `De «${item.name}» ya se reservaron o vendieron ${minimum} para el ${day}: el stock no puede ser menor.`,
        );
      }
    }
  }

  /** Solo controla los platos que se suman: uno ya ofrecido puede haberse dado de baja después. */
  private async checkAddedDishes(
    transaction: Transaction,
    menu: { publishedAt: Date | null },
    current: { dishId: string }[],
    items: MenuItemInput[],
  ): Promise<void> {
    const currentIds = new Set(current.map((item) => item.dishId));
    const addedIds = [...new Set(items.map((item) => item.dishId))].filter(
      (id) => !currentIds.has(id),
    );
    const added = await transaction
      .select({ name: dishes.name, photoId: dishPhotos.id })
      .from(dishes)
      .leftJoin(dishPhotos, eq(dishPhotos.dishId, dishes.id))
      .where(and(inArray(dishes.id, addedIds), eq(dishes.isActive, true)));
    if (added.length !== addedIds.length) {
      throw new BadRequestException("Hay un plato que no existe o está dado de baja.");
    }
    // En un borrador puede faltar la foto: se exige al publicarlo.
    if (menu.publishedAt) checkHavePhoto(added);
  }
}

/** Los clientes ven todos los platos con su foto (RN-37). */
function checkHavePhoto(offered: { name: string; photoId: string | null }[]): void {
  const incomplete = offered.find((dish) => dish.photoId === null);
  if (incomplete) {
    throw new ConflictException(
      `A «${incomplete.name}» le falta la foto. Subila antes de ofrecerlo.`,
    );
  }
}

function checkWeekIsNotOver(monday: string, today: string): void {
  if (getDaysLeft(monday, today).length === 0) {
    throw new ConflictException("Esa semana ya terminó: su menú no se puede cambiar.");
  }
}

/** Un plato aparece una sola vez por día: la fecha y el plato alcanzan para reconocerlo. */
function keyOf({ date, dishId }: { date: string; dishId: string }): string {
  return `${date} ${dishId}`;
}
