import { newAccountSchema } from "@noon-kitchen/contracts";
import { Link } from "react-router";
import { z } from "zod";
import { TextField } from "../ui/TextField.js";
import { AccountPage } from "./AccountPage.js";
import { signIn } from "./session-api.js";
import { useAccountForm } from "./use-account-form.js";

const credentialsSchema = z.object({
  email: newAccountSchema.shape.email,
  // No se controla el largo: las reglas para crear una contraseña no son para escribir la que ya existe.
  password: z.string().min(1, "Escribí la contraseña."),
});

export function SignInPage() {
  const { fieldErrors, problem, isSending, handleSubmit } = useAccountForm(
    credentialsSchema,
    signIn,
  );

  return (
    <AccountPage
      title="Iniciar sesión"
      submitLabel="Iniciar sesión"
      sendingLabel="Iniciando sesión…"
      problem={problem}
      isSending={isSending}
      onSubmit={handleSubmit}
      footer={
        <>
          ¿No tenés cuenta?{" "}
          <Link to="/crear-cuenta" className="font-medium text-brand underline">
            Creá una
          </Link>
          <Link to="/recuperar" className="mt-3 block font-medium text-brand underline">
            Olvidé mi contraseña
          </Link>
        </>
      }
    >
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        errors={fieldErrors.email}
      />
      <TextField
        label="Contraseña"
        name="password"
        type="password"
        autoComplete="current-password"
        errors={fieldErrors.password}
      />
    </AccountPage>
  );
}
