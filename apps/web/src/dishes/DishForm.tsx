import { dishInputSchema, type Dish, type DishInput, type Tag } from "@noon-kitchen/contracts";
import { useId, useState, type SubmitEvent } from "react";
import { z } from "zod";
import { UserError } from "../api/send-json.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { TextField } from "../ui/TextField.js";
import { DISH_FIELDS, readDishForm } from "./read-dish-form.js";
import { TagCheckboxes } from "./TagCheckboxes.js";

interface DishFormProps {
  /** Plato que se edita; `null` para uno nuevo. */
  dish: Dish | null;
  tags: Tag[];
  onSave: (input: DishInput) => Promise<void>;
  onCancel: () => void;
}

type AllergensAnswer = DishInput["allergens"]["kind"];

export function DishForm({ dish, tags, onSave, onCancel }: DishFormProps) {
  const allergensNoteId = useId();
  const [allergensAnswer, setAllergensAnswer] = useState(() => initialAnswer(dish));
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedTagIds = new Set(dish?.tags.map((tag) => tag.id));
  const allergensError = fieldErrors.allergens?.[0];

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    setProblem(null);

    const input = dishInputSchema.safeParse(readDishForm(new FormData(form)));
    if (!input.success) {
      const errors: FieldErrors = z.flattenError(input.error).fieldErrors;
      setFieldErrors(errors);
      focusFirstInvalidField(form, errors);
      return;
    }
    setFieldErrors({});

    setIsSaving(true);
    try {
      await onSave(input.data);
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  function renderAnswer(answer: AllergensAnswer, label: string) {
    return (
      <label className="flex min-h-11 items-center gap-3">
        <input
          type="radio"
          name={DISH_FIELDS.allergens}
          value={answer}
          checked={allergensAnswer === answer}
          onChange={() => setAllergensAnswer(answer)}
          className="size-5 accent-brand"
        />
        {label}
      </label>
    );
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
      className="max-w-lg space-y-5"
    >
      <h1 className="text-2xl font-semibold">{dish ? "Editar plato" : "Nuevo plato"}</h1>
      <TextField
        label="Nombre"
        name={DISH_FIELDS.name}
        autoComplete="off"
        defaultValue={dish?.name}
        errors={fieldErrors.name}
      />
      <TextField
        label="Descripción"
        name={DISH_FIELDS.description}
        autoComplete="off"
        isMultiline
        defaultValue={dish?.description}
        errors={fieldErrors.description}
      />
      <fieldset aria-describedby={allergensError ? allergensNoteId : undefined}>
        <legend className="font-medium">Alérgenos</legend>
        {renderAnswer("none", "No contiene alérgenos")}
        {renderAnswer("contains", "Contiene alérgenos")}
        {allergensAnswer === "contains" && (
          <div className="ml-8">
            <TagCheckboxes
              name={DISH_FIELDS.allergenTagIds}
              tags={tags.filter((tag) => tag.type === "allergen")}
              selectedIds={selectedTagIds}
            />
          </div>
        )}
        {allergensError && (
          <p id={allergensNoteId} className="mt-1 text-sm text-danger">
            {allergensError}
          </p>
        )}
      </fieldset>
      <fieldset>
        <legend className="font-medium">Dieta</legend>
        <TagCheckboxes
          name={DISH_FIELDS.dietTagIds}
          tags={tags.filter((tag) => tag.type === "diet")}
          selectedIds={selectedTagIds}
        />
      </fieldset>
      <p role="alert" className="font-medium text-danger empty:hidden">
        {problem}
      </p>
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSaving}
          className="min-h-12 rounded-lg bg-brand px-6 font-semibold text-white hover:bg-brand-dark disabled:opacity-70"
        >
          {isSaving ? "Guardando…" : "Guardar plato"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="min-h-12 rounded-lg border border-line px-6 font-medium"
        >
          Cancelar
        </button>
      </div>
    </form>
  );
}

/** Un plato nuevo empieza sin respuesta, para que haya que elegir una. */
function initialAnswer(dish: Dish | null): AllergensAnswer | null {
  if (!dish) return null;
  return dish.tags.some((tag) => tag.type === "allergen") ? "contains" : "none";
}
