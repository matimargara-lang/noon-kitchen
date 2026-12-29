import { stockSettingsSchema, type StockSettings } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { Button } from "../ui/Button.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { Panel } from "../ui/Panel.js";
import { TextField } from "../ui/TextField.js";
import { UnsavedChangesWarning } from "../ui/UnsavedChangesWarning.js";
import { describeStockSplit, readStockForm } from "./stock-form.js";

interface StockFormProps {
  /** Configuración guardada. */
  settings: StockSettings;
  isBusy: boolean;
  onSave: (settings: StockSettings) => void;
}

export function StockForm({ settings, isBusy, onSave }: StockFormProps) {
  const [draft, setDraft] = useState<Record<keyof StockSettings, unknown>>(settings);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const hasChanges = draft.counterPercent !== settings.counterPercent;

  const result = stockSettingsSchema.safeParse(draft);
  const errors: FieldErrors = result.success ? {} : z.flattenError(result.error).fieldErrors;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!result.success) {
      setWasSubmitted(true);
      focusFirstInvalidField(event.currentTarget, errors);
      return;
    }
    setWasSubmitted(false);
    onSave(result.data);
  }

  return (
    <Panel>
      {hasChanges && <UnsavedChangesWarning />}
      <form
        noValidate
        onChange={(event) => setDraft(readStockForm(new FormData(event.currentTarget)))}
        onSubmit={handleSubmit}
        className="grid items-start gap-5 @md:grid-cols-2 @3xl:grid-cols-4"
      >
        <TextField
          label="Porcentaje de cada plato"
          name="counterPercent"
          type="number"
          autoComplete="off"
          defaultValue={String(settings.counterPercent)}
          // Los errores esperan al primer intento de guardar; después se actualizan al corregir.
          errors={wasSubmitted ? errors["counterPercent"] : undefined}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 @md:col-span-full">
          <Button type="submit" disabled={isBusy}>
            {isBusy ? "Guardando…" : "Guardar porcentaje"}
          </Button>
          <p aria-live="polite">
            {result.success
              ? describeStockSplit(result.data)
              : "Escribí un porcentaje entre 0 y 100 para ver el reparto."}
          </p>
        </div>
      </form>
    </Panel>
  );
}
