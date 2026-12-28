import { getServiceDays } from "@noon-kitchen/contracts";
import { useRef, useState } from "react";
import { UserError } from "../api/send-json.js";
import { focusFirstInvalidField } from "../ui/focus-first-invalid-field.js";
import { useUnsavedChangesWarning } from "../ui/use-unsaved-changes-warning.js";
import { DayEditor } from "./DayEditor.js";
import { publishMenu, saveMenu, type WeekData } from "./menu-api.js";
import {
  keyOf,
  readDraft,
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
  /** Vuelve a pedir la semana después de guardar. */
  onSaved: () => Promise<void>;
}

/** Edita una semana. Los cambios se guardan todos juntos. */
export function WeekEditor({ week, onSaved }: WeekEditorProps) {
  const { menu, previousMenu, dishes, closedDays } = week;
  const formRef = useRef<HTMLFormElement>(null);
  const [draft, setDraft] = useState(() => toDraft(menu));
  const [hasChanges, setHasChanges] = useState(false);
  const [errors, setErrors] = useState(NO_ERRORS);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  useUnsavedChangesWarning(hasChanges);

  const isPublished = menu.publishedAt !== null;

  function changeDraft(next: DraftItem[]): void {
    setDraft(next);
    setHasChanges(true);
    setNotice(null);
  }

  async function send({ andPublish }: { andPublish: boolean }): Promise<void> {
    setNotice(null);
    setProblem(null);
    const result = readDraft(draft);
    setErrors(result.ok ? NO_ERRORS : result.errors);
    if (!result.ok) {
      setProblem("Revisá los datos marcados.");
      if (formRef.current) focusFirstInvalidField(formRef.current, toFieldErrors(result.errors));
      return;
    }
    if (andPublish && !window.confirm(PUBLISH_QUESTION)) return;

    setIsSending(true);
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
      setIsSending(false);
    }
  }

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        void send({ andPublish: false });
      }}
    >
      <p className="mb-5 mt-2">
        {isPublished
          ? "Publicado. Lo que guardes lo ven los clientes."
          : "Borrador. Los clientes todavía no lo ven."}
      </p>
      {getServiceDays(menu.monday).map((date) => (
        <DayEditor
          key={date}
          date={date}
          items={draft.filter((item) => item.date === date)}
          dishes={dishes}
          closedReason={closedDays.find((day) => day.date === date)?.reason ?? null}
          errors={errors}
          onAdd={(dishId) =>
            changeDraft([
              ...draft,
              { date, dishId, price: suggestPrice(dishId, draft, previousMenu), stock: "" },
            ])
          }
          onChange={(changed) =>
            changeDraft(draft.map((item) => (keyOf(item) === keyOf(changed) ? changed : item)))
          }
          onRemove={(removed) =>
            changeDraft(draft.filter((item) => keyOf(item) !== keyOf(removed)))
          }
        />
      ))}
      <div className="sticky bottom-0 border-t border-line/40 bg-white py-4">
        <p role="alert" className="mb-3 font-medium text-danger empty:hidden">
          {problem}
        </p>
        <p role="status" className="mb-3 font-medium text-brand empty:hidden">
          {notice}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isSending || !hasChanges}
            className={`min-h-12 rounded-lg px-5 font-semibold disabled:opacity-60 ${isPublished ? "bg-brand text-white hover:bg-brand-dark" : "border border-line"}`}
          >
            {isPublished ? "Guardar cambios" : "Guardar borrador"}
          </button>
          {!isPublished && (
            <button
              type="button"
              disabled={isSending || draft.length === 0}
              onClick={() => void send({ andPublish: true })}
              className="min-h-12 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
            >
              Publicar menú
            </button>
          )}
          {hasChanges && <span className="text-sm text-muted">Hay cambios sin guardar.</span>}
        </div>
      </div>
    </form>
  );
}

function describeResult(options: { andPublish: boolean; isPublished: boolean }): string {
  if (options.andPublish) return "Publicaste el menú. Los clientes ya lo pueden ver.";
  return options.isPublished ? "Guardaste los cambios." : "Guardaste el borrador.";
}
