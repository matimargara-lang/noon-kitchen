/** Aviso de que no llegaron los datos, con un botón para pedirlos otra vez. */
export function LoadProblem({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert">
      <p>{message}</p>
      <button type="button" onClick={onRetry} className="min-h-11 font-medium text-brand underline">
        Probar de nuevo
      </button>
    </div>
  );
}
