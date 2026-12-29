import { newPasswordSchema } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useLocation } from "react-router";
import { MessagePage } from "../ui/MessagePage.js";
import { TextField } from "../ui/TextField.js";
import { TextLink } from "../ui/TextLink.js";
import { AccountForm } from "./AccountForm.js";
import { choosePassword } from "./session-api.js";
import { useAccountForm } from "./use-account-form.js";

/** Pantalla del enlace que llega por email para elegir una contraseña. */
export function NewPasswordPage() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get("token");
  const [isDone, setIsDone] = useState(false);
  const { fieldErrors, problem, isSending, handleSubmit } = useAccountForm(
    newPasswordSchema,
    async ({ password }) => {
      await choosePassword(token ?? "", password);
      setIsDone(true);
    },
  );

  if (isDone) {
    return (
      <MessagePage title="Guardamos tu contraseña">
        <p>Ya podés entrar con ella.</p>
        <TextLink to="/ingresar">Iniciar sesión</TextLink>
      </MessagePage>
    );
  }
  if (!token) {
    return (
      <MessagePage title="El enlace está incompleto">
        <p>Abrilo de nuevo desde el email o pedí otro.</p>
        <TextLink to="/recuperar">Pedir otro enlace</TextLink>
      </MessagePage>
    );
  }

  return (
    <AccountForm
      title="Elegí tu contraseña"
      submitLabel="Guardar contraseña"
      sendingLabel="Guardando…"
      problem={problem}
      isSending={isSending}
      onSubmit={handleSubmit}
      footer={<TextLink to="/recuperar">Pedir otro enlace</TextLink>}
    >
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="new-password"
        hint="Al menos 8 caracteres."
        errors={fieldErrors.password}
      />
    </AccountForm>
  );
}
