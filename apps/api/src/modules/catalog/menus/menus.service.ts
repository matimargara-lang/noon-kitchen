import {
  getServiceDays,
  type MenuInput,
  type MenuItemInput,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { dishes } from "../dishes/dishes.schema.js";
import { dailyDishes, weeklyMenus } from "./menus.schema.js";

@Injectable()
export class MenusService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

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
      })
      .from(dailyDishes)
      .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
      .where(eq(dailyDishes.menuId, menu.id))
      .orderBy(asc(dailyDishes.date), asc(dishes.name));
    return { monday, publishedAt: menu.publishedAt?.toISOString() ?? null, items };
  }

  /** Deja el menú de esa semana con este contenido, sea un borrador o esté publicado. */
  async save(monday: string, { items }: MenuInput): Promise<void> {
    const serviceDays = new Set(getServiceDays(monday));
    if (!items.every((item) => serviceDays.has(item.date))) {
      throw new BadRequestException("Hay un plato en un día que no es de esa semana.");
    }

    await this.database.transaction(async (transaction) => {
      // Crea la semana si no existe. Si existe, no cambia nada, pero la bloquea hasta terminar.
      const [menu] = await transaction
        .insert(weeklyMenus)
        .values({ monday })
        .onConflictDoUpdate({ target: weeklyMenus.monday, set: { monday } })
        .returning();
      if (!menu) throw new Error("La base no devolvió el menú guardado.");
      if (menu.publishedAt && items.length === 0) {
        throw new ConflictException("Un menú publicado necesita al menos un plato.");
      }

      const current = await transaction
        .select({ id: dailyDishes.id, date: dailyDishes.date, dishId: dailyDishes.dishId })
        .from(dailyDishes)
        .where(eq(dailyDishes.menuId, menu.id));
      await this.checkAddedDishes(transaction, current, items);

      const keptKeys = new Set(items.map((item) => keyOf(item)));
      const removedIds = current.filter((item) => !keptKeys.has(keyOf(item))).map(({ id }) => id);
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
  async publish(monday: string): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const [menu] = await transaction
        .select()
        .from(weeklyMenus)
        .where(eq(weeklyMenus.monday, monday))
        .for("update");
      if (menu?.publishedAt) throw new ConflictException("El menú de esa semana ya se publicó.");

      const offered = menu
        ? await transaction
            .select({ name: dishes.name, isActive: dishes.isActive })
            .from(dailyDishes)
            .innerJoin(dishes, eq(dishes.id, dailyDishes.dishId))
            .where(eq(dailyDishes.menuId, menu.id))
        : [];
      if (!menu || offered.length === 0) {
        throw new ConflictException("Agregá al menos un plato antes de publicar.");
      }
      // Pudo darse de baja después de guardar el borrador.
      const retired = offered.find((dish) => !dish.isActive);
      if (retired)
        throw new ConflictException(`«${retired.name}» está dado de baja. Sacalo del menú.`);

      await transaction
        .update(weeklyMenus)
        .set({ publishedAt: sql`now()` })
        .where(eq(weeklyMenus.id, menu.id));
    });
  }

  /** Solo controla los platos que se suman: uno ya ofrecido puede haberse dado de baja después. */
  private async checkAddedDishes(
    transaction: Transaction,
    current: { dishId: string }[],
    items: MenuItemInput[],
  ): Promise<void> {
    const currentIds = new Set(current.map((item) => item.dishId));
    const addedIds = [...new Set(items.map((item) => item.dishId))].filter(
      (id) => !currentIds.has(id),
    );
    const activeCount = await transaction.$count(
      dishes,
      and(inArray(dishes.id, addedIds), eq(dishes.isActive, true)),
    );
    if (activeCount !== addedIds.length) {
      throw new BadRequestException("Hay un plato que no existe o está dado de baja.");
    }
  }
}

/** Un plato aparece una sola vez por día: la fecha y el plato alcanzan para reconocerlo. */
function keyOf({ date, dishId }: { date: string; dishId: string }): string {
  return `${date} ${dishId}`;
}
