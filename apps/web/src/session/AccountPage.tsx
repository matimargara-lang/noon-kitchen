import type { ReactNode, SubmitEvent } from "react";
import { Navigate } from "react-router";
import { useSession } from "./session-context.js";

interface AccountPageProps {
  title: string;
  submitLabel: string;
  sendingLabel: string;
  problem: string | null;
  isSending: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  /** Los campos del formulario. */
  children: ReactNode;
  /** Enlace a la otra pantalla. */
  footer: ReactNode;
}

/** Estructura de las pantallas de cuenta. Quien ya inició sesión vuelve al inicio. */
export function AccountPage(props: AccountPageProps) {
  const { session } = useSession();
  if (session.status === "loading") return <p role="status">Cargando…</p>;
  if (session.status === "signed-in") return <Navigate to="/" replace />;

  return (
    <div className="mx-auto max-w-sm">
      <title>{`${props.title} · Noon Kitchen`}</title>
      <h1 className="text-2xl font-semibold">{props.title}</h1>
      <form
        noValidate
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          void props.onSubmit(event);
        }}
      >
        {props.children}
        <p role="alert" className="font-medium text-danger empty:hidden">
          {props.problem}
        </p>
        <button
          type="submit"
          disabled={props.isSending}
          className="min-h-12 w-full rounded-lg bg-brand px-4 font-semibold text-white hover:bg-brand-dark disabled:opacity-70"
        >
          {props.isSending ? props.sendingLabel : props.submitLabel}
        </button>
      </form>
      <p className="mt-6">{props.footer}</p>
    </div>
  );
}
