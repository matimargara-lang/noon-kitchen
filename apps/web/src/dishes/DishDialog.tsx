import { dishInputSchema, type Dish, type DishInput, type Tag } from "@noon-kitchen/contracts";
import { useId, useState, type SubmitEvent } from "react";
import { z } from "zod";
import { UserError } from "../api/send-json.js";
import { Button } from "../ui/Button.js";
import { ChoiceField } from "../ui/ChoiceField.js";
import { Dialog } from "../ui/Dialog.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { TextField } from "../ui/TextField.js";
import { UNSAVED_CHANGES_QUESTION, useReloadWarning } from "../ui/use-unsaved-changes-warning.js";
import { describePhotoProblem, type PhotoChoice } from "./photo-choice.js";
import { PhotoField } from "./PhotoField.js";
import { DISH_FIELDS, readDishForm } from "./read-dish-form.js";
import { TagCheckboxes } from "./TagCheckboxes.js";

interface DishDialogProps {
  /** Plato que se edita; `null` para uno nuevo. */
  dish: Dish | null;
  tags: Tag[];
  onSave: (input: DishInput) => Promise<void>;
  onClose: () => void;
}

type AllergensAnswer = DishInput["allergens"]["kind"];

/** Ventana para crear o editar un plato. */
export function DishDialog({ dish, tags, onSave, onClose }: DishDialogProps) {
  const allergensNoteId = useId();
  const [allergensAnswer, setAllergensAnswer] = useState(() => initialAnswer(dish));
  const [photoChoice, setPhotoChoice] = useState<PhotoChoice>({ kind: "none" });
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  useReloadWarning(hasChanges);

  const selectedTagIds = new Set(dish?.tags.map((tag) => tag.id));
  const hasPhoto = Boolean(dish?.photoId);
  const allergensError = fieldErrors.allergens?.[0];

  // Un archivo ilegible se avisa al elegirlo; que falte la foto, recién al guardar.
  const photoError =
    photoChoice.kind === "unreadable" || (fieldErrors.photo && photoChoice.kind !== "reading")
      ? describePhotoProblem(photoChoice, hasPhoto)
      : null;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    setProblem(null);

    const photo = photoChoice.kind === "ready" ? photoChoice.photo : null;
    const input = dishInputSchema.safeParse({ ...readDishForm(new FormData(form)), photo });
    const errors: FieldErrors = input.success ? {} : z.flattenError(input.error).fieldErrors;
    // Va aparte del esquema: que falte depende de si el plato ya tiene una.
    const photoProblem = describePhotoProblem(photoChoice, hasPhoto);
    if (photoProblem) errors.photo = [photoProblem];
    setFieldErrors(errors);
    if (!input.success || photoProblem) {
      focusFirstInvalidField(form, errors);
      return;
    }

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

  function handleCancel(): void {
    if (isSaving) return;
    if (!hasChanges || window.confirm(UNSAVED_CHANGES_QUESTION)) onClose();
  }

  function renderAnswer(answer: AllergensAnswer, label: string) {
    return (
      <ChoiceField
        type="radio"
        name={DISH_FIELDS.allergens}
        value={answer}
        checked={allergensAnswer === answer}
        onChange={() => setAllergensAnswer(answer)}
      >
        {label}
      </ChoiceField>
    );
  }

  return (
    <Dialog title={dish ? "Editar plato" : "Nuevo plato"} onCancel={handleCancel}>
      <form
        noValidate
        onChange={() => setHasChanges(true)}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        className="space-y-5"
      >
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
        <PhotoField
          name={DISH_FIELDS.photo}
          currentPhotoId={dish?.photoId ?? null}
          choice={photoChoice}
          error={photoError}
          onChange={setPhotoChoice}
        />
        <fieldset aria-describedby={allergensError ? allergensNoteId : undefined}>
          <legend className="font-semibold">Alérgenos</legend>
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
          <legend className="font-semibold">Dieta</legend>
          <TagCheckboxes
            name={DISH_FIELDS.dietTagIds}
            tags={tags.filter((tag) => tag.type === "diet")}
            selectedIds={selectedTagIds}
          />
        </fieldset>
        <p role="alert" className="font-semibold text-danger empty:hidden">
          {problem}
        </p>
        <div className="flex flex-wrap items-center gap-6">
          <Button type="submit" disabled={isSaving}>
            {isSaving ? "Guardando…" : "Guardar plato"}
          </Button>
          <Button variant="text" onClick={handleCancel}>
            Cancelar
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** Un plato nuevo empieza sin respuesta, para que haya que elegir una. */
function initialAnswer(dish: Dish | null): AllergensAnswer | null {
  if (!dish) return null;
  return dish.tags.some((tag) => tag.type === "allergen") ? "contains" : "none";
}
