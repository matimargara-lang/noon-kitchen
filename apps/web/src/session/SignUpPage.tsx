import { newAccountSchema } from "@noon-kitchen/contracts";
import { TextField } from "../ui/TextField.js";
import { TextLink } from "../ui/TextLink.js";
import { AccountPage } from "./AccountPage.js";
import { signUp } from "./session-api.js";
import { useAccountForm } from "./use-account-form.js";
import { useReturnPath } from "./use-return-path.js";

export function SignUpPage() {
  const returnTo = useReturnPath();
  const { fieldErrors, problem, isSending, handleSubmit } = useAccountForm(
    newAccountSchema,
    signUp,
  );

  return (
    <AccountPage
      title="Crear cuenta"
      submitLabel="Crear cuenta"
      sendingLabel="Creando cuenta…"
      problem={problem}
      isSending={isSending}
      onSubmit={handleSubmit}
      footer={
        <>
          ¿Ya tenés cuenta?{" "}
          <TextLink to="/ingresar" state={{ returnTo }}>
            Iniciá sesión
          </TextLink>
        </>
      }
    >
      <TextField label="Nombre" name="name" autoComplete="name" errors={fieldErrors.name} />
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
        autoComplete="new-password"
        hint="Al menos 8 caracteres."
        errors={fieldErrors.password}
      />
    </AccountPage>
  );
}
