import { STAFF_ROLES, staffInvitationSchema, type StaffInvitation } from "@noon-kitchen/contracts";
import { useId, useState, type SubmitEvent } from "react";
import { z } from "zod";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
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
    <form
      noValidate
      onSubmit={(event) => void handleSubmit(event)}
      className="mt-6 grid max-w-lg gap-5"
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
      <fieldset aria-describedby={roleError ? roleErrorId : undefined}>
        <legend className="font-medium">Dónde trabaja</legend>
        <div className="flex gap-6">
          {STAFF_ROLES.map((role) => (
            <label key={role} className="flex min-h-11 items-center gap-3">
              <input type="radio" name="role" value={role} className="size-5 accent-brand" />
              {ROLE_NAMES[role]}
            </label>
          ))}
        </div>
        {roleError && (
          <p id={roleErrorId} className="text-sm text-danger">
            {roleError}
          </p>
        )}
      </fieldset>
      <button
        type="submit"
        disabled={isBusy}
        className="min-h-12 justify-self-start rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
      >
        Enviar invitación
      </button>
    </form>
  );
}
