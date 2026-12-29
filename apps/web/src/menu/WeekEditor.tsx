import { getDaysLeft, getShopDate, type Dish } from "@noon-kitchen/contracts";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { UserError } from "../api/send-json.js";
import { Button } from "../ui/Button.js";
import { focusFirstInvalidField } from "../ui/focus-first-invalid-field.js";
import { UnsavedChangesWarning } from "../ui/UnsavedChangesWarning.js";
import { DayColumn } from "./DayColumn.js";
import { DayTabs } from "./DayTabs.js";
import { DishPicker } from "./DishPicker.js";
import { UnavailableDishDialog, type UnavailableDish } from "./UnavailableDishDialog.js";
import { publishMenu, saveMenu, type WeekData } from "./menu-api.js";
import { describeMissingDays, getStartingDate, toWeekDays } from "./week-days.js";
import {
  fieldNameOf,
  keyOf,
  readDraft,
  repeatWeek,
  suggestPrice,
  toDraft,
  toFieldErrors,
  type DraftItem,
  type DraftItemErrors,
} from "./week-draft.js";

const NO_ERRORS: ReadonlyMap<string, DraftItemErrors> = new Map();
const PUBLISH_QUESTION = "Los clientes van a ver este menú. ¿Publicarlo?";

interface WeekEditorProps {
  week: WeekData;
  dishes: Dish[];
  /** Vuelve a pedir la semana después de guardar. */
  onSaved: () => Promise<void>;
}

/** Edita una semana. Los cambios se guardan todos juntos. */
export function WeekEditor({ week, dishes, onSaved }: WeekEditorProps) {
  const { menu, previousMenu, closedDays } = week;
  const formRef = useRef<HTMLFormElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState(() => toDraft(menu));
  const [hasChanges, setHasChanges] = useState(false);
  /** Los errores se muestran después de intentar guardar, y se van a medida que se corrigen. */
  const [showsErrors, setShowsErrors] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [sending, setSending] = useState<"save" | "publish" | null>(null);
  /** Día para el que se están eligiendo platos, o `null` si la ventana está cerrada. */
  const [pickingDate, setPickingDate] = useState<string | null>(null);
  /** Plato que se está por marcar como no disponible. */
  const [unavailableDish, setUnavailableDish] = useState<UnavailableDish | null>(null);

  const today = getShopDate(new Date());
  const editableItems = draft.filter((item) => item.date >= today);
  const result = readDraft(editableItems);
  const errors = showsErrors && !result.ok ? result.errors : NO_ERRORS;
  const days = toWeekDays({ menu, closedDays, draft, errors, today });
  /** Día que se ve cuando la semana no entra completa. */
  const [selectedDate, setSelectedDate] = useState(() => getStartingDate(days));

  const isPublished = menu.publishedAt !== null;
  const publishedItems = new Map(isPublished ? menu.items.map((item) => [keyOf(item), item]) : []);
  const isOver = getDaysLeft(menu.monday, today).length === 0;
  const isSending = sending !== null;

  function changeDraft(next: DraftItem[]): void {
    setDraft(next);
    setHasChanges(true);
    setNotice(null);
    setProblem(null);
  }

  // Solo con la semana vacía: así no pisa nada de lo que ya se cargó.
  const repeatableItems =
    editableItems.length > 0
      ? []
      : repeatWeek(previousMenu, {
          openDates: new Set(
            days.filter((day) => !day.isPast && day.closedReason === null).map((day) => day.date),
          ),
          activeDishIds: new Set(dishes.filter((dish) => dish.isActive).map((dish) => dish.id)),
        });

  function handleRepeat(): void {
    const [first] = repeatableItems;
    if (!first) return;
    // El botón desaparece al usarlo: el foco pasa al primer plato copiado.
    flushSync(() => {
      changeDraft([...draft, ...repeatableItems]);
      setNotice("Copiaste la semana anterior. Revisala y guardala.");
      setSelectedDate(first.date);
    });
    focusField(fieldNameOf(keyOf(first), "price"));
  }

  function findDishesToAdd(date: string): Dish[] {
    const offeredIds = new Set(
      draft.filter((item) => item.date === date).map((item) => item.dishId),
    );
    return dishes.filter((dish) => dish.isActive && !offeredIds.has(dish.id));
  }

  function handleAdd(date: string, dishIds: string[]): void {
    const added = dishIds.map((dishId) => ({
      date,
      dishId,
      price: suggestPrice(dishId, draft, previousMenu),
      stock: "",
    }));
    // Al instante, y no cuando React quiera: el campo tiene que existir para recibir el foco.
    flushSync(() => {
      changeDraft([...draft, ...added]);
      setPickingDate(null);
      // Un plato recién agregado todavía no tiene stock: no es un error hasta que se intente guardar.
      setShowsErrors(false);
    });
    const [first] = added;
    if (first) focusField(fieldNameOf(keyOf(first), first.price === "" ? "price" : "stock"));
  }

  function focusField(name: string): void {
    const field = formRef.current?.elements.namedItem(name);
    if (field instanceof HTMLInputElement) field.focus();
  }

  async function send({ andPublish }: { andPublish: boolean }): Promise<void> {
    setNotice(null);
    setProblem(null);
    if (!result.ok) {
      // Primero se muestra el día con el error: un campo oculto no puede recibir el foco.
      flushSync(() => {
        setShowsErrors(true);
        setProblem("Revisá los datos marcados.");
        setSelectedDate(findFirstDate(editableItems, result.errors) ?? selectedDate);
      });
      if (formRef.current) focusFirstInvalidField(formRef.current, toFieldErrors(result.errors));
      return;
    }
    setShowsErrors(false);
    if (andPublish && !window.confirm(PUBLISH_QUESTION)) return;

    setSending(andPublish ? "publish" : "save");
    try {
      await saveMenu(menu.monday, result.input);
      setHasChanges(false);
      if (andPublish) await publishMenu(menu.monday);
      await onSaved();
      setNotice(describeResult({ andPublish, isPublished }));
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
    } finally {
      setSending(null);
    }
  }

  return (
    <>
      {hasChanges && <UnsavedChangesWarning />}
      <form
        ref={formRef}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void send({ andPublish: false });
        }}
        className="@container"
      >
        <p className="mt-2">{describeWeek({ isOver, isPublished })}</p>
        {repeatableItems.length > 0 && (
          <div className="mt-4">
            <Button variant="secondary" onClick={handleRepeat}>
              Repetir la semana anterior
            </Button>
          </div>
        )}
        <div className="mt-6 @5xl:hidden">
          <DayTabs days={days} selectedDate={selectedDate} onSelect={setSelectedDate} />
        </div>
        <div className="mt-3 grid gap-3 @5xl:mt-6 @5xl:grid-cols-5">
          {days.map((day) => (
            <div
              key={day.date}
              className={day.date === selectedDate ? undefined : "hidden @5xl:block"}
            >
              <DayColumn
                day={day}
                dishes={dishes}
                errors={errors}
                publishedItems={publishedItems}
                onAdd={findDishesToAdd(day.date).length > 0 ? () => setPickingDate(day.date) : null}
                onChange={(changed) =>
                  changeDraft(
                    draft.map((item) => (keyOf(item) === keyOf(changed) ? changed : item)),
                  )
                }
                onRemove={(removed) =>
                  changeDraft(draft.filter((item) => keyOf(item) !== keyOf(removed)))
                }
                onMarkUnavailable={setUnavailableDish}
              />
            </div>
          ))}
        </div>
        {!isOver && (
          <div className="sticky bottom-0 mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-rule bg-page py-3">
            <div ref={messagesRef} tabIndex={-1} className="font-semibold">
              <p role="alert" className="text-danger empty:hidden">
                {problem}
              </p>
              <p role="status" className="text-success empty:hidden">
                {notice}
              </p>
              {!problem && !notice && (
                <p>
                  {describeMissingDays(days)} {hasChanges && "Hay cambios sin guardar."}
                </p>
              )}
            </div>
            <div className="grid grow auto-cols-fr grid-flow-col gap-2 sm:grow-0 sm:auto-cols-auto">
              <Button
                type="submit"
                variant={isPublished ? "primary" : "secondary"}
                disabled={isSending || !hasChanges}
              >
                {getSaveLabel({ isSaving: sending === "save", isPublished })}
              </Button>
              {!isPublished && (
                <Button
                  disabled={isSending || editableItems.length === 0}
                  onClick={() => void send({ andPublish: true })}
                >
                  {sending === "publish" ? "Publicando…" : "Publicar menú"}
                </Button>
              )}
            </div>
          </div>
        )}
      </form>
      {pickingDate !== null && (
        <DishPicker
          date={pickingDate}
          dishes={findDishesToAdd(pickingDate)}
          onAdd={(dishIds) => handleAdd(pickingDate, dishIds)}
          onCancel={() => setPickingDate(null)}
        />
      )}
      {unavailableDish && (
        <UnavailableDishDialog
          dish={unavailableDish}
          onMarked={async (doneNotice) => {
            setUnavailableDish(null);
            setProblem(null);
            setNotice(doneNotice);
            await onSaved();
            // El botón que abrió la ventana ya no está: el foco pasa al aviso.
            messagesRef.current?.focus();
          }}
          onClose={() => setUnavailableDish(null)}
        />
      )}
    </>
  );
}

/** El primer día de la semana que tiene un error. */
function findFirstDate(
  items: DraftItem[],
  errors: ReadonlyMap<string, DraftItemErrors>,
): string | undefined {
  return items
    .filter((item) => errors.has(keyOf(item)))
    .map(({ date }) => date)
    .sort()[0];
}

function describeWeek({ isOver, isPublished }: { isOver: boolean; isPublished: boolean }): string {
  if (isOver) return "Esta semana ya terminó. Podés consultarla, pero no cambiarla.";
  return isPublished
    ? "Publicado. Lo que guardes lo ven los clientes."
    : "Borrador. Los clientes todavía no lo ven.";
}

function getSaveLabel(options: { isSaving: boolean; isPublished: boolean }): string {
  if (options.isSaving) return "Guardando…";
  return options.isPublished ? "Guardar cambios" : "Guardar borrador";
}

function describeResult(options: { andPublish: boolean; isPublished: boolean }): string {
  if (options.andPublish) return "Publicaste el menú. Los clientes ya lo pueden ver.";
  return options.isPublished ? "Guardaste los cambios." : "Guardaste el borrador.";
}
