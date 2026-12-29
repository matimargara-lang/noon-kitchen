import type { Dish, DishInput, Tag } from "@noon-kitchen/contracts";
import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { asc, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { DishPhotosService } from "./dish-photos.service.js";
import { dishes, dishPhotos, dishTags, tags } from "./dishes.schema.js";

@Injectable()
export class DishesService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly dishPhotosService: DishPhotosService,
  ) {}

  async listTags(): Promise<Tag[]> {
    return this.database.select().from(tags).orderBy(asc(tags.name));
  }

  /** Todos los platos, también los dados de baja. */
  async list(): Promise<Dish[]> {
    // Dos consultas y no una por plato: con 50 platos serían 51.
    const allDishes = await this.database
      .select({
        id: dishes.id,
        name: dishes.name,
        description: dishes.description,
        isActive: dishes.isActive,
        photoId: dishPhotos.id,
      })
      .from(dishes)
      .leftJoin(dishPhotos, eq(dishPhotos.dishId, dishes.id))
      .orderBy(asc(dishes.name));
    const allDishTags = await this.database
      .select({ dishId: dishTags.dishId, tag: tags })
      .from(dishTags)
      .innerJoin(tags, eq(tags.id, dishTags.tagId))
      .orderBy(asc(tags.name));

    const tagsByDish = Map.groupBy(allDishTags, (row) => row.dishId);
    return allDishes.map((dish) => ({
      ...dish,
      tags: (tagsByDish.get(dish.id) ?? []).map((row) => row.tag),
    }));
  }

  async create(input: DishInput): Promise<{ id: string }> {
    return this.database.transaction(async (transaction) => {
      const [dish] = await transaction
        .insert(dishes)
        .values({ name: input.name, description: input.description })
        .returning({ id: dishes.id });
      if (!dish) throw new Error("La base no devolvió el plato creado.");

      await this.saveTags(transaction, dish.id, input);
      if (input.photo) await this.dishPhotosService.replace(transaction, dish.id, input.photo);
      return dish;
    });
  }

  async update(id: string, input: DishInput): Promise<void> {
    await this.database.transaction(async (transaction) => {
      // Va primero: bloquea el plato, y dos ediciones a la vez no mezclan sus etiquetas.
      const [dish] = await transaction
        .update(dishes)
        .set({ name: input.name, description: input.description })
        .where(eq(dishes.id, id))
        .returning({ id: dishes.id });
      if (!dish) throw new NotFoundException("Ese plato no existe.");

      await transaction.delete(dishTags).where(eq(dishTags.dishId, id));
      await this.saveTags(transaction, id, input);
      if (input.photo) await this.dishPhotosService.replace(transaction, id, input.photo);
    });
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    const [dish] = await this.database
      .update(dishes)
      .set({ isActive })
      .where(eq(dishes.id, id))
      .returning({ id: dishes.id });
    if (!dish) throw new NotFoundException("Ese plato no existe.");
  }

  private async saveTags(
    transaction: Transaction,
    dishId: string,
    { allergens, dietTagIds }: DishInput,
  ): Promise<void> {
    const allergenIds = new Set(allergens.kind === "contains" ? allergens.tagIds : []);
    const dietIds = new Set(dietTagIds);
    const tagIds = [...allergenIds, ...dietIds];
    if (tagIds.length === 0) return;

    const found = await transaction.select().from(tags).where(inArray(tags.id, tagIds));
    const areValid =
      found.length === tagIds.length &&
      found.every((tag) => (tag.type === "allergen" ? allergenIds : dietIds).has(tag.id));
    if (!areValid) throw new BadRequestException("Alguna de las etiquetas no es válida.");

    await transaction.insert(dishTags).values(tagIds.map((tagId) => ({ dishId, tagId })));
  }
}
