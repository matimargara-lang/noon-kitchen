import { closedDaySchema, type ClosedDay } from "@noon-kitchen/contracts";
import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { Button } from "../ui/Button.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { Panel } from "../ui/Panel.js";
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
    <Panel>
      <h3 className="text-lg font-bold">Cerrar un día</h3>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-5 grid grow grid-rows-[auto_1fr_auto] items-start gap-5 @md:grid-cols-2 @md:grid-rows-[1fr_auto]"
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
        <div className="@md:col-span-2">
          <Button type="submit" disabled={isBusy}>
            Cerrar el día
          </Button>
        </div>
      </form>
    </Panel>
  );
}
