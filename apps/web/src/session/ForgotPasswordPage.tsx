import { newAccountSchema } from "@noon-kitchen/contracts";
import { useState } from "react";
import { PageTitle } from "../ui/PageTitle.js";
import { TextField } from "../ui/TextField.js";
import { TextLink } from "../ui/TextLink.js";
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
        <PageTitle>Revisá tu email</PageTitle>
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
      footer={<TextLink to="/ingresar">Volver a iniciar sesión</TextLink>}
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
