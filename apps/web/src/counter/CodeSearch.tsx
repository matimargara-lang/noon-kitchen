import { useId, type RefObject, type SubmitEvent } from "react";
import { Button } from "../ui/Button.js";
import { FIELD_STYLE } from "../ui/field-style.js";

interface CodeSearchProps {
  inputRef: RefObject<HTMLInputElement | null>;
  code: string;
  /** Qué tiene de malo el código, o por qué no se encontró. */
  problem: string | null;
  isBusy: boolean;
  onCodeChange: (code: string) => void;
  onSearch: () => void;
}

/** Campo grande para el código: se lee de lejos y se escribe rápido, con la fila esperando. */
export function CodeSearch(props: CodeSearchProps) {
  const { inputRef, code, problem, isBusy, onCodeChange, onSearch } = props;
  const id = useId();
  const noteId = `${id}-note`;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (!isBusy) onSearch();
  }

  return (
    <form noValidate onSubmit={handleSubmit}>
      <label htmlFor={id} className="block font-semibold">
        Código de retiro
      </label>
      <div className="mt-1 flex flex-wrap items-stretch gap-3">
        <input
          ref={inputRef}
          id={id}
          value={code}
          onChange={(event) => onCodeChange(event.target.value)}
          // Es lo único que se hace en esta pantalla: se puede escribir apenas aparece.
          autoFocus
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          translate="no"
          enterKeyHint="search"
          aria-invalid={problem !== null}
          aria-describedby={noteId}
          className={`min-h-16 w-full min-w-0 font-title text-4xl font-extrabold tracking-wide uppercase lining-nums sm:w-72 ${FIELD_STYLE}`}
        />
        <Button type="submit" aria-disabled={isBusy}>
          Buscar pedido
        </Button>
      </div>
      <div id={noteId} className="mt-2">
        <p role="alert" className="font-semibold text-danger empty:hidden">
          {problem}
        </p>
        {problem === null && (
          <p className="text-sm text-muted">El cliente lo tiene en «Mis pedidos».</p>
        )}
      </div>
    </form>
  );
}
