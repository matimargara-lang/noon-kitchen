import type { z } from "zod";

/** Pide datos a la API y comprueba que tengan la forma acordada. */
export async function fetchJson<Data>(
  path: string,
  schema: z.ZodType<Data>,
  signal?: AbortSignal,
): Promise<Data> {
  const response = await fetch(`/api/${path}`, { signal });
  if (!response.ok) throw new Error(`La API respondió ${response.status} en ${path}.`);
  return schema.parse(await response.json());
}
