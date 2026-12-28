import { useState, type SubmitEvent } from "react";
import { z } from "zod";
import { UserError } from "../api/send-json.js";
import { focusFirstInvalidField, type FieldErrors } from "../ui/focus-first-invalid-field.js";
import { useSession } from "./session-context.js";

interface AccountFormState {
  fieldErrors: FieldErrors;
  /** Problema del formulario entero, por ejemplo una contraseña equivocada. */
  problem: string | null;
  isSending: boolean;
  handleSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
}

/** Lo que comparten las pantallas de cuenta: validar, enviar y contar qué salió mal. */
export function useAccountForm<Data>(
  schema: z.ZodType<Data>,
  send: (data: Data) => Promise<void>,
): AccountFormState {
  const { refresh } = useSession();
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const form = event.currentTarget;
    setProblem(null);

    const data = schema.safeParse(Object.fromEntries(new FormData(form)));
    if (!data.success) {
      const errors: FieldErrors = z.flattenError(data.error).fieldErrors;
      setFieldErrors(errors);
      focusFirstInvalidField(form, errors);
      return;
    }
    setFieldErrors({});

    setIsSending(true);
    try {
      await send(data.data);
      await refresh();
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
    } finally {
      setIsSending(false);
    }
  }

  return { fieldErrors, problem, isSending, handleSubmit };
}
