import { z } from "zod";
import { ResendEmailSender } from "../src/modules/notifications/email/resend-email-sender.js";
import { startFakeServer, type Answer } from "./fake-server.js";

const API_KEY = "clave-de-prueba";

/** Estricto: un campo mal escrito no pasa. */
const emailSchema = z.strictObject({
  from: z.string().regex(/^[^<>]+ <[^\s<>@]+@[^\s<>@]+>$/),
  to: z.email(),
  subject: z.string().min(1),
  text: z.string().min(1),
});

type SentEmail = z.infer<typeof emailSchema>;

/** Un Resend de mentira, que responde como dice la documentación del 31/12/2026. */
export interface FakeResend {
  emailSender: ResendEmailSender;
  /** Los que salieron de verdad: uno repetido con la misma clave no se suma. */
  sentEmails: SentEmail[];
  setIsOverQuota: (isOverQuota: boolean) => void;
  close: () => void;
}

export async function startFakeResend(): Promise<FakeResend> {
  const sentEmails: SentEmail[] = [];
  /** Lo que se mandó con cada clave. */
  const sentByKey = new Map<string, string>();
  let isOverQuota = false;

  const server = await startFakeServer(({ method, headers }, url, body) => {
    if (!headers["user-agent"]) return fail(403, "1010");
    if (headers.authorization !== `Bearer ${API_KEY}`) return fail(401, "validation_error");
    if (`${method} ${url.pathname}` !== "POST /emails") return fail(404, "not_found");
    if (isOverQuota) return fail(429, "daily_quota_exceeded");

    const key = headers["idempotency-key"];
    const content = JSON.stringify(body);
    if (typeof key === "string") {
      const previous = sentByKey.get(key);
      if (previous === content) return { status: 200, content: { id: key } };
      if (previous !== undefined) return fail(409, "invalid_idempotent_request");
    }
    sentEmails.push(emailSchema.parse(body));
    if (typeof key === "string") sentByKey.set(key, content);
    return { status: 200, content: { id: String(sentEmails.length) } };
  });

  return {
    emailSender: new ResendEmailSender({
      apiKey: API_KEY,
      from: "Noon Kitchen <avisos@ejemplo.com>",
      apiUrl: server.url,
    }),
    sentEmails,
    setIsOverQuota: (value) => (isOverQuota = value),
    close: server.close,
  };
}

function fail(status: number, name: string): Answer {
  return { status, content: { name, message: "No se pudo.", statusCode: status } };
}
