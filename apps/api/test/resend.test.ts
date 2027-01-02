import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { ResendEmailSender } from "../src/modules/notifications/email/resend-email-sender.js";
import { EmailOutbox } from "../src/modules/notifications/index.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { startFakeResend, type FakeResend } from "./fake-resend.js";
import { startTestApp, type TestApp } from "./test-app.js";

const NOW = new Date("2085-01-01T12:00:00Z");
const LATER = new Date("2085-01-01T13:00:00Z");

let app: TestApp;
let resend: FakeResend;

beforeAll(async () => {
  resend = await startFakeResend();
  app = await startTestApp("resend", { emailSender: resend.emailSender });
});

beforeEach(() => {
  resend.sentEmails.length = 0;
  resend.setIsOverQuota(false);
});

afterAll(async () => {
  await app.close();
  resend.close();
});

/** Anota un aviso, como lo hace `orders`. */
async function addToOutbox(subject: string): Promise<void> {
  await app
    .get<Database>(DATABASE)
    .transaction((transaction) =>
      app
        .get(EmailOutbox)
        .add(transaction, [
          { to: "ana@ejemplo.com", subject, text: "Hola, Ana.", expiresAt: LATER },
        ]),
    );
}

function sendPending(): Promise<void> {
  return app.get(EmailOutbox).sendPending(NOW);
}

it("envía el aviso con el remitente del local", async () => {
  await addToOutbox("Tu pedido");

  await sendPending();

  expect(resend.sentEmails).toEqual([
    {
      from: "Noon Kitchen <avisos@ejemplo.com>",
      to: "ana@ejemplo.com",
      subject: "Tu pedido",
      text: "Hola, Ana.",
    },
  ]);
});

it("si se acabó la cuota del día, los avisos salen después", async () => {
  await addToOutbox("Uno");
  await addToOutbox("Dos");
  resend.setIsOverQuota(true);
  await sendPending();
  expect(resend.sentEmails).toEqual([]);

  resend.setIsOverQuota(false);
  await sendPending();

  expect(resend.sentEmails.map((email) => email.subject)).toEqual(["Uno", "Dos"]);
});

it("si se corta justo después de enviar, el reintento no lo manda dos veces", async () => {
  await addToOutbox("Una sola vez");
  const { emailSender } = resend;
  const send = emailSender.send.bind(emailSender);
  const spy = vi.spyOn(emailSender, "send").mockImplementationOnce(async (email) => {
    await send(email);
    throw new Error("Se cortó antes de guardar que salió.");
  });

  await sendPending();
  await sendPending();

  expect(spy).toHaveBeenCalledTimes(2);
  expect(resend.sentEmails).toHaveLength(1);
  spy.mockRestore();
});

it("la invitación y el enlace de contraseña también salen por Resend", async () => {
  await app.request("staff", {
    method: "POST",
    body: { name: "Sofía", email: "sofia@ejemplo.com", role: "counter" },
    cookie: app.adminCookie,
  });
  await app.request("auth/request-password-reset", {
    method: "POST",
    body: { email: "ana.resend@ejemplo.com" },
  });

  await vi.waitFor(() =>
    expect(resend.sentEmails.map((email) => email.to)).toEqual([
      "sofia@ejemplo.com",
      "ana.resend@ejemplo.com",
    ]),
  );
});

it("el error dice qué pasó y no muestra la clave", async () => {
  resend.setIsOverQuota(true);
  const email = { to: "ana@ejemplo.com", subject: "Hola", text: "Hola." };

  await expect(resend.emailSender.send(email)).rejects.toThrow(
    "Resend respondió 429. daily_quota_exceeded: No se pudo.",
  );
  const unreachable = new ResendEmailSender({
    apiKey: "clave-secreta",
    from: "Noon Kitchen <avisos@ejemplo.com>",
    apiUrl: "http://localhost:1",
  });
  await expect(unreachable.send(email)).rejects.not.toThrow("clave-secreta");
});
