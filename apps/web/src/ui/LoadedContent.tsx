import type { ReactNode } from "react";
import type { Loaded } from "../api/use-loaded.js";
import { LoadProblem } from "./LoadProblem.js";

interface LoadedContentProps<Data> {
  loaded: Loaded<Data>;
  loadingText: string;
  problemText: string;
  onRetry: () => Promise<void>;
  children: (data: Data) => ReactNode;
}

/** Muestra datos de la API, o lo que haya que mostrar mientras no están. */
export function LoadedContent<Data>(props: LoadedContentProps<Data>) {
  const { loaded, loadingText, problemText, onRetry, children } = props;

  switch (loaded.status) {
    case "loading":
      return (
        // El alto evita que el pie suba y vuelva a bajar. El texto espera un momento antes de verse:
        // si los datos llegan enseguida, sería un parpadeo.
        <div className="min-h-dvh">
          <p role="status" className="animate-appear-late">
            {loadingText}
          </p>
        </div>
      );
    case "error":
      return <LoadProblem message={problemText} onRetry={() => void onRetry()} />;
    case "ready":
      return <div className="motion-safe:animate-appear">{children(loaded.data)}</div>;
  }
}
