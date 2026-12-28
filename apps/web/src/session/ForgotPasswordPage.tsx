import { newAccountSchema } from "@noon-kitchen/contracts";
import { useState } from "react";
import { Link } from "react-router";
import { TextField } from "../ui/TextField.js";
import { AccountPage } from "./AccountPage.js";
import { requestPasswordLink } from "./session-api.js";
import { useAccountForm } from "./use-account-form.js";

const emailSchema = newAccountSchema.pick({ email: true });

/** Pide por email un enlace para cambiar la contraseña (RF-05). */
export function ForgotPasswordPage() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { fieldErrors, problem, isSending, handleSubmit } = useAccountForm(
    emailSchema,
    async ({ email }) => {
      await requestPasswordLink(email);
      setSentTo(email);
    },
  );

  if (sentTo !== null) {
    return (
      <div role="status">
        <title>Revisá tu email · Noon Kitchen</title>
        <h1 className="text-2xl font-semibold">Revisá tu email</h1>
        {/* No dice si la cuenta existe: cualquiera podría averiguar quién tiene una. */}
        <p className="mt-2 break-words">
          Si {sentTo} tiene una cuenta, te enviamos un enlace para cambiar la contraseña. Vence en
          una hora.
        </p>
        <p className="mt-2">Si no lo ves, fijate en el correo no deseado.</p>
      </div>
    );
  }

  return (
    <AccountPage
      title="Recuperar la contraseña"
      submitLabel="Enviarme un enlace"
      sendingLabel="Enviando…"
      problem={problem}
      isSending={isSending}
      onSubmit={handleSubmit}
      footer={
        <Link to="/ingresar" className="font-medium text-brand underline">
          Volver a iniciar sesión
        </Link>
      }
    >
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        errors={fieldErrors.email}
      />
    </AccountPage>
  );
}
