import { healthStatusSchema, type HealthStatus } from "@noon-kitchen/contracts";

/** Pregunta a la API si está funcionando. Falla si no hay conexión o la respuesta no es la acordada. */
export async function fetchHealth(signal?: AbortSignal): Promise<HealthStatus> {
  const response = await fetch("/api/health", { signal });
  return healthStatusSchema.parse(await response.json());
}
