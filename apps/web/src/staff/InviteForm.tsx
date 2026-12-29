import { STAFF_ROLES, staffInvitationSchema, type StaffInvitation } from "@noon-kitchen/contracts";
import { useId, useState, type SubmitEvent } from "react";
import { z } from "zod";
import { Button } from "../ui/Button.js";
import { ChoiceField } from "../ui/ChoiceField.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { Panel } from "../ui/Panel.js";
import { TextField } from "../ui/TextField.js";
import { ROLE_NAMES } from "./role-names.js";

interface InviteFormProps {
  isBusy: boolean;
  /** Devuelve si se pudo invitar, para vaciar el formulario. */
  onInvite: (invitation: StaffInvitation) => Promise<boolean>;
}

export function InviteForm({ isBusy, onInvite }: InviteFormProps) {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const roleErrorId = useId();
  const roleError = fieldErrors["role"]?.[0];

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    const invitation = staffInvitationSchema.safeParse(Object.fromEntries(new FormData(form)));
    if (!invitation.success) {
      const errors: FieldErrors = z.flattenError(invitation.error).fieldErrors;
      setFieldErrors(errors);
      focusFirstInvalidField(form, errors);
      return;
    }
    setFieldErrors({});
    if (await onInvite(invitation.data)) form.reset();
  }

  return (
    <Panel>
      <h3 className="text-lg font-bold">Invitar a alguien</h3>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="mt-5 grid items-start gap-5 @md:grid-cols-2"
      >
        <TextField label="Nombre" name="name" autoComplete="off" errors={fieldErrors["name"]} />
        <TextField
          label="Email"
          name="email"
          type="email"
          autoComplete="off"
          hint="Le va a llegar un enlace para elegir su contraseña."
          errors={fieldErrors["email"]}
        />
        <fieldset className="@md:col-span-2" aria-describedby={roleError ? roleErrorId : undefined}>
          <legend className="font-semibold">Dónde trabaja</legend>
          <div className="flex gap-6">
            {STAFF_ROLES.map((role) => (
              <ChoiceField key={role} type="radio" name="role" value={role}>
                {ROLE_NAMES[role]}
              </ChoiceField>
            ))}
          </div>
          {roleError && (
            <p id={roleErrorId} className="text-sm text-danger">
              {roleError}
            </p>
          )}
        </fieldset>
        <div className="@md:col-span-2">
          <Button type="submit" disabled={isBusy}>
            Enviar invitación
          </Button>
        </div>
      </form>
    </Panel>
  );
}
