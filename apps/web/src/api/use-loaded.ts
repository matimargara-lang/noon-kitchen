import { useEffect, useEffectEvent, useState } from "react";

/** Datos que vienen de la API: todavía cargando, con error o listos. */
export type Loaded<Data> =
  { status: "loading" } | { status: "error" } | { status: "ready"; data: Data };

type Load<Data> = (signal?: AbortSignal) => Promise<Data>;

/**
 * Trae datos al aparecer el componente, y `reload` los vuelve a pedir.
 * Para traer otros datos, por ejemplo de otra semana, se le cambia la `key` al componente.
 */
export function useLoaded<Data>(load: Load<Data>): {
  loaded: Loaded<Data>;
  reload: () => Promise<void>;
} {
  const [loaded, setLoaded] = useState<Loaded<Data>>({ status: "loading" });

  const readOnMount = useEffectEvent((signal: AbortSignal) => read(load, signal));
  useEffect(() => {
    const controller = new AbortController();
    void readOnMount(controller.signal).then((current) => {
      if (!controller.signal.aborted) setLoaded(current);
    });
    return () => controller.abort();
  }, []);

  async function reload(): Promise<void> {
    setLoaded(await read(load));
  }

  return { loaded, reload };
}

async function read<Data>(load: Load<Data>, signal?: AbortSignal): Promise<Loaded<Data>> {
  try {
    return { status: "ready", data: await load(signal) };
  } catch (error: unknown) {
    if (!signal?.aborted) console.error("No se pudieron traer los datos:", error);
    return { status: "error" };
  }
}
