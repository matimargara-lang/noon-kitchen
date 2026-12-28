import { closedDaySchema, type ClosedDay } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { TextField } from "../ui/TextField.js";

interface CloseDayFormProps {
  /** Fecha de hoy en el local: no se puede cerrar un día que ya pasó. */
  today: string;
  isBusy: boolean;
  /** Devuelve si se pudo guardar, para vaciar el formulario. */
  onClose: (day: ClosedDay) => Promise<boolean>;
}

export function CloseDayForm({ today, isBusy, onClose }: CloseDayFormProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const upcomingDaySchema = closedDaySchema.refine(({ date }) => date >= today, {
    path: ["date"],
    message: "Elegí una fecha desde hoy.",
  });

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const day = upcomingDaySchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!day.success) {
      const errors: FieldErrors = z.flattenError(day.error).fieldErrors;
      setFieldErrors(errors);
      focusFirstInvalidField(form, errors);
      return;
    }
    setFieldErrors({});
    if (await onClose(day.data)) form.reset();
  }

  return (
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="mt-6 grid max-w-lg gap-5"
    >
      <TextField
        label="Fecha"
        name="date"
        type="date"
        autoComplete="off"
        errors={fieldErrors["date"]}
      />
      <TextField
        label="Motivo"
        name="reason"
        autoComplete="off"
        hint="Lo van a ver los clientes. Por ejemplo: Navidad, o Vacaciones."
        errors={fieldErrors["reason"]}
      />
      <button
        type="submit"
        disabled={isBusy}
        className="min-h-12 justify-self-start rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        Cerrar ese día
      </button>
    </form>
  );
}
