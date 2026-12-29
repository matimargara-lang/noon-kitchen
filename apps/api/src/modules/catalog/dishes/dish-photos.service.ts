import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { DATABASE, type Database, type Transaction } from "../../../shared/database/index.js";
import { dishPhotos } from "./dishes.schema.js";

@Injectable()
export class DishPhotosService {
  constructor(@Inject(DATABASE) private readonly database: Database) {}

  async find(id: string): Promise<Buffer> {
    const [photo] = await this.database
      .select({ content: dishPhotos.content })
      .from(dishPhotos)
      .where(eq(dishPhotos.id, id));
    if (!photo) throw new NotFoundException("Esa foto no existe.");
    return photo.content;
  }

  /** Reemplaza la foto del plato por esta, que llega en base64. La nueva tiene otro id. */
  async replace(transaction: Transaction, dishId: string, photo: string): Promise<void> {
    await transaction.delete(dishPhotos).where(eq(dishPhotos.dishId, dishId));
    await transaction.insert(dishPhotos).values({ dishId, content: Buffer.from(photo, "base64") });
  }
}
