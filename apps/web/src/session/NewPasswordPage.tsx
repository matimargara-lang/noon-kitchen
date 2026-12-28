import { newPasswordSchema } from "@noon-kitchen/contracts";
import { useState } from "react";
import { Link, useLocation } from "react-router";
import { TextField } from "../ui/TextField.js";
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
      <>
        <title>Contraseña guardada · Noon Kitchen</title>
        <p role="status">Guardamos tu contraseña.</p>
        <Link to="/ingresar" className="font-medium text-brand underline">
          Iniciar sesión
        </Link>
      </>
    );
  }
  if (!token) {
    return (
      <>
        <title>Enlace incompleto · Noon Kitchen</title>
        <p role="alert">A este enlace le falta una parte. Abrilo de nuevo desde el email.</p>
      </>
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
      footer={
        <Link to="/recuperar" className="font-medium text-brand underline">
          Pedir otro enlace
        </Link>
      }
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
