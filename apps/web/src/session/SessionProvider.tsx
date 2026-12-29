import { useEffect, useState, type ReactNode } from "react";
import { fetchCurrentUser } from "./session-api.js";
import { SessionContext, type Session } from "./session-context.js";

async function readSession(signal?: AbortSignal): Promise<Session> {
  try {
    const user = await fetchCurrentUser(signal);
    return user ? { status: "signed-in", user } : { status: "signed-out" };
  } catch (error: unknown) {
    if (!signal?.aborted) console.error("No se pudo leer la sesión:", error);
    return { status: "unreachable" };
  }
}

/** Averigua una sola vez quién inició sesión y lo comparte con toda la web. */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    void readSession(controller.signal).then((current) => {
      if (!controller.signal.aborted) setSession(current);
    });
    return () => controller.abort();
  }, []);

  async function refresh(): Promise<void> {
    setSession(await readSession());
  }

  return <SessionContext value={{ session, refresh }}>{children}</SessionContext>;
}
