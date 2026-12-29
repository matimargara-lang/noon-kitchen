import { newAccountSchema } from "@noon-kitchen/contracts";
import { z } from "zod";
import { IS_DEMO } from "../demo/is-demo.js";
import { TextField } from "../ui/TextField.js";
import { TextLink } from "../ui/TextLink.js";
import { AccountPage } from "./AccountPage.js";
import { signIn } from "./session-api.js";
import { useAccountForm } from "./use-account-form.js";
import { useReturnPath } from "./use-return-path.js";

const credentialsSchema = z.object({
  email: newAccountSchema.shape.email,
  // No se controla el largo: las reglas para crear una contraseña no son para escribir la que ya existe.
  password: z.string().min(1, "Escribí la contraseña."),
});

export function SignInPage() {
  const returnTo = useReturnPath();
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
          <TextLink to="/crear-cuenta" state={{ returnTo }}>
            Creá una
          </TextLink>
          <span className="mt-3 block">
            <TextLink to="/recuperar">Olvidé mi contraseña</TextLink>
          </span>
          {IS_DEMO && (
            <span className="mt-3 block">
              ¿Solo querés probar?{" "}
              <TextLink to="/demo" state={{ returnTo }}>
                Entrá sin registrarte
              </TextLink>
            </span>
          )}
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
