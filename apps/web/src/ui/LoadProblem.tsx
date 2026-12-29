import { Button } from "./Button.js";

/** Aviso de que no llegaron los datos, con un botón para pedirlos otra vez. */
export function LoadProblem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <p>{message}</p>
      <Button variant="text" onClick={onRetry}>
        Probar de nuevo
      </Button>
    </div>
  );
}
