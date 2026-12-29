import type { ReactNode, SubmitEvent } from "react";
import { Button } from "../ui/Button.js";
import { PageTitle } from "../ui/PageTitle.js";
import { Panel } from "../ui/Panel.js";

export interface AccountFormProps {
  title: string;
  submitLabel: string;
  sendingLabel: string;
  problem: string | null;
  isSending: boolean;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  /** Los campos del formulario. */
  children: ReactNode;
  /** Enlace a otra pantalla. */
  footer?: ReactNode;
}

/** Título, campos, problema y botón de las pantallas de cuenta. */
export function AccountForm(props: AccountFormProps) {
  return (
    <div className="mx-auto max-w-md">
      <title>{`${props.title} · Noon Kitchen`}</title>
      <PageTitle>{props.title}</PageTitle>
      <div className="mt-6">
        <Panel>
          <form
            noValidate
            className="grid gap-5"
            onSubmit={(event) => {
              void props.onSubmit(event);
            }}
          >
            {props.children}
            <p role="alert" className="font-semibold text-danger empty:hidden">
              {props.problem}
            </p>
            <Button type="submit" disabled={props.isSending}>
              {props.isSending ? props.sendingLabel : props.submitLabel}
            </Button>
          </form>
        </Panel>
      </div>
      {props.footer && <p className="mt-6">{props.footer}</p>}
    </div>
  );
}
