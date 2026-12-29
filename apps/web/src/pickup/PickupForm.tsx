import { pickupSettingsSchema, type PickupSettings } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { Button } from "../ui/Button.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { Panel } from "../ui/Panel.js";
import { TextField } from "../ui/TextField.js";
import { UnsavedChangesWarning } from "../ui/UnsavedChangesWarning.js";
import { describeSlots, readPickupForm } from "./pickup-form.js";

interface PickupFormProps {
  /** Configuración guardada. */
  settings: PickupSettings;
  isBusy: boolean;
  onSave: (settings: PickupSettings) => void;
}

export function PickupForm({ settings, isBusy, onSave }: PickupFormProps) {
  const [draft, setDraft] = useState<Record<keyof PickupSettings, unknown>>(settings);
  const [wasSubmitted, setWasSubmitted] = useState(false);
  const hasChanges =
    draft.opensAt !== settings.opensAt ||
    draft.closesAt !== settings.closesAt ||
    draft.slotMinutes !== settings.slotMinutes ||
    draft.slotCapacity !== settings.slotCapacity;

  const result = pickupSettingsSchema.safeParse(draft);
  const errors: FieldErrors = result.success ? {} : z.flattenError(result.error).fieldErrors;
  // Los errores esperan al primer intento de guardar; después se actualizan al corregir.
  const shownErrors = wasSubmitted ? errors : {};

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
        onChange={(event) => setDraft(readPickupForm(new FormData(event.currentTarget)))}
        onSubmit={handleSubmit}
        className="grid items-start gap-5 @md:grid-cols-2 @3xl:grid-cols-4"
      >
        <TextField
          label="Empieza"
          name="opensAt"
          type="time"
          autoComplete="off"
          defaultValue={settings.opensAt}
          errors={shownErrors["opensAt"]}
        />
        <TextField
          label="Termina"
          name="closesAt"
          type="time"
          autoComplete="off"
          defaultValue={settings.closesAt}
          errors={shownErrors["closesAt"]}
        />
        <TextField
          label="Minutos por turno"
          name="slotMinutes"
          type="number"
          autoComplete="off"
          defaultValue={String(settings.slotMinutes)}
          errors={shownErrors["slotMinutes"]}
        />
        <TextField
          label="Pedidos por turno"
          name="slotCapacity"
          type="number"
          autoComplete="off"
          defaultValue={String(settings.slotCapacity)}
          errors={shownErrors["slotCapacity"]}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 @md:col-span-full">
          <Button type="submit" disabled={isBusy}>
            {isBusy ? "Guardando…" : "Guardar turnos"}
          </Button>
          <p aria-live="polite">
            {result.success ? describeSlots(result.data) : "Revisá los datos para ver los turnos."}
          </p>
        </div>
      </form>
    </Panel>
  );
}
