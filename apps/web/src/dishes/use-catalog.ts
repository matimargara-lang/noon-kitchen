import { useEffect, useState } from "react";
import { fetchCatalog, type Catalog } from "./dishes-api.js";

type CatalogState = { status: "loading" } | { status: "error" } | ({ status: "ready" } & Catalog);

/** Platos y etiquetas, con una forma de volver a pedirlos después de un cambio. */
export function useCatalog(): { catalog: CatalogState; reload: () => Promise<void> } {
  const [catalog, setCatalog] = useState<CatalogState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    void readCatalog(controller.signal).then((current) => {
      if (!controller.signal.aborted) setCatalog(current);
    });
    return () => controller.abort();
  }, []);

  async function reload(): Promise<void> {
    setCatalog(await readCatalog());
  }

  return { catalog, reload };
}

async function readCatalog(signal?: AbortSignal): Promise<CatalogState> {
  try {
    return { status: "ready", ...(await fetchCatalog(signal)) };
  } catch (error: unknown) {
    if (!signal?.aborted) console.error("No se pudieron traer los platos:", error);
    return { status: "error" };
  }
}
