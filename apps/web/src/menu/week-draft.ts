import { addDays, menuInputSchema, type MenuInput, type WeeklyMenu } from "@noon-kitchen/contracts";
import type { FieldErrors } from "../ui/focus-first-invalid-field.js";
import { formatPriceText, parsePriceText } from "./price-text.js";

/** Un plato de un día mientras se edita: precio y stock son el texto tal como se escribió. */
export interface DraftItem {
  date: string;
  dishId: string;
  price: string;
  stock: string;
}

export interface DraftItemErrors {
  price?: string;
  stock?: string;
}

type ReadDraftResult =
  { ok: true; input: MenuInput } | { ok: false; errors: Map<string, DraftItemErrors> };

/** Un plato aparece una sola vez por día: la fecha y el plato alcanzan para reconocerlo. */
export function keyOf({ date, dishId }: Pick<DraftItem, "date" | "dishId">): string {
  return `${date} ${dishId}`;
}

/** Nombre del campo en el formulario, único en toda la semana. */
export function fieldNameOf(itemKey: string, field: keyof DraftItemErrors): string {
  return `${itemKey} ${field}`;
}

export function toDraft(menu: WeeklyMenu): DraftItem[] {
  return menu.items.map(({ date, dishId, price, stock }) => ({
    date,
    dishId,
    price: formatPriceText(price),
    stock: String(stock),
  }));
}

const DAYS_IN_WEEK = 7;

interface RepeatOptions {
  /** Días que se pueden cargar: ni pasados ni cerrados. */
  openDates: ReadonlySet<string>;
  activeDishIds: ReadonlySet<string>;
}

/** Los platos de la semana anterior, una semana después. Deja afuera lo que ya no se puede ofrecer. */
export function repeatWeek(
  previous: WeeklyMenu,
  { openDates, activeDishIds }: RepeatOptions,
): DraftItem[] {
  return toDraft(previous)
    .map((item) => ({ ...item, date: addDays(item.date, DAYS_IN_WEEK) }))
    .filter((item) => openDates.has(item.date) && activeDishIds.has(item.dishId));
}

/** Último precio conocido de un plato: el de otro día de esta semana o el de la anterior. */
export function suggestPrice(dishId: string, draft: DraftItem[], previous: WeeklyMenu): string {
  const inDraft = draft.findLast((item) => item.dishId === dishId && item.price !== "");
  if (inDraft) return inDraft.price;
  const inPrevious = previous.items.findLast((item) => item.dishId === dishId);
  return inPrevious ? formatPriceText(inPrevious.price) : "";
}

/** Convierte lo escrito en el menú que espera la API, o dice qué está mal en cada plato. */
export function readDraft(draft: DraftItem[]): ReadDraftResult {
  const result = menuInputSchema.safeParse({
    items: draft.map(({ date, dishId, price, stock }) => ({
      date,
      dishId,
      price: parsePriceText(price),
      stock: Number(stock),
    })),
  });
  if (result.success) return { ok: true, input: result.data };

  const errors = new Map<string, DraftItemErrors>();
  for (const { path, message } of result.error.issues) {
    const [, index, field] = path;
    const item = typeof index === "number" ? draft[index] : undefined;
    if (!item || (field !== "price" && field !== "stock")) continue;
    const key = keyOf(item);
    errors.set(key, { [field]: message, ...errors.get(key) });
  }
  return { ok: false, errors };
}

/** Los mismos errores, agrupados por el nombre de cada campo del formulario. */
export function toFieldErrors(errors: ReadonlyMap<string, DraftItemErrors>): FieldErrors {
  const fieldErrors: FieldErrors = {};
  for (const [key, { price, stock }] of errors) {
    if (price) fieldErrors[fieldNameOf(key, "price")] = [price];
    if (stock) fieldErrors[fieldNameOf(key, "stock")] = [stock];
  }
  return fieldErrors;
}
