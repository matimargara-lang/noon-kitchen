import {
  dishSchema,
  tagSchema,
  type Dish,
  type DishInput,
  type Tag,
} from "@noon-kitchen/contracts";
import { z } from "zod";
import { sendJson } from "../api/send-json.js";

export interface Catalog {
  dishes: Dish[];
  tags: Tag[];
}

/** Trae los platos, también los dados de baja, y las etiquetas que se pueden elegir. */
export async function fetchCatalog(signal?: AbortSignal): Promise<Catalog> {
  const [dishes, tags] = await Promise.all([
    fetchList("dishes", dishSchema, signal),
    fetchList("dishes/tags", tagSchema, signal),
  ]);
  return { dishes, tags };
}

export async function createDish(input: DishInput): Promise<void> {
  await sendJson({ method: "POST", path: "dishes", body: input });
}

export async function updateDish(id: string, input: DishInput): Promise<void> {
  await sendJson({ method: "PUT", path: `dishes/${id}`, body: input });
}

export async function setDishActive(id: string, isActive: boolean): Promise<void> {
  await sendJson({ method: "PUT", path: `dishes/${id}/active`, body: { isActive } });
}

async function fetchList<Item>(
  path: string,
  schema: z.ZodType<Item>,
  signal?: AbortSignal,
): Promise<Item[]> {
  const response = await fetch(`/api/${path}`, { signal });
  if (!response.ok) throw new Error(`La API respondió ${response.status} en ${path}.`);
  return z.array(schema).parse(await response.json());
}
