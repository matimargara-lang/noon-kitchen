import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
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

  /**
   * Guarda la foto, que llega en base64, en lugar de la anterior. La nueva tiene otro id.
   * Con `null` deja la que está; si no hay ninguna, no se puede guardar el plato (RN-37).
   */
  async save(transaction: Transaction, dishId: string, photo: string | null): Promise<void> {
    const ofDish = eq(dishPhotos.dishId, dishId);
    if (photo === null) {
      if ((await transaction.$count(dishPhotos, ofDish)) === 0) {
        throw new BadRequestException("Subí una foto del plato.");
      }
      return;
    }
    await transaction.delete(dishPhotos).where(ofDish);
    await transaction.insert(dishPhotos).values({ dishId, content: Buffer.from(photo, "base64") });
  }
}
