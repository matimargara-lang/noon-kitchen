import { getServiceDays, type MenuInput, type WeeklyMenu } from "@noon-kitchen/contracts";
import { BadRequestException, ConflictException, Inject, Injectable } from "@nestjs/common";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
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

  /** Reemplaza el borrador de esa semana por este contenido. */
  async saveDraft(monday: string, { items }: MenuInput): Promise<void> {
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
      if (menu.publishedAt) throw new ConflictException("El menú de esa semana ya se publicó.");

      const dishIds = [...new Set(items.map((item) => item.dishId))];
      const activeCount = await transaction.$count(
        dishes,
        and(inArray(dishes.id, dishIds), eq(dishes.isActive, true)),
      );
      if (activeCount !== dishIds.length) {
        throw new BadRequestException("Hay un plato que no existe o está dado de baja.");
      }

      await transaction.delete(dailyDishes).where(eq(dailyDishes.menuId, menu.id));
      if (items.length > 0) {
        await transaction
          .insert(dailyDishes)
          .values(items.map((item) => ({ ...item, menuId: menu.id })));
      }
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
}
