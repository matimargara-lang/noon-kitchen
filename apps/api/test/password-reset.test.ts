import { waitUntil } from "@vercel/functions";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { startTestApp, type TestApp } from "./test-app.js";

const OLD_PASSWORD = "contraseña-anterior";
const NEW_PASSWORD = "contraseña-nueva";

// Afuera de Vercel no hace nada: se reemplaza para ver qué se le pide.
vi.mock("@vercel/functions", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  waitUntil: vi.fn(),
}));

let app: TestApp;

beforeAll(async () => {
  app = await startTestApp("recuperar");
});

afterAll(async () => {
  await app.close();
});

function post(path: string, body: object, cookie?: string): Promise<Response> {
  return app.request(path, { method: "POST", body, cookie });
}

function requestReset(email: string): Promise<Response> {
  return post("auth/request-password-reset", { email });
}

async function signUp(email: string): Promise<string> {
  return app.cookieOf(
    await post("auth/sign-up/email", { name: "Ana", email, password: OLD_PASSWORD }),
  );
}

async function signInStatus(email: string, password: string): Promise<number> {
  return (await post("auth/sign-in/email", { email, password })).status;
}

async function choosePassword(token: string | undefined): Promise<number> {
  return (await post("auth/reset-password", { token, newPassword: NEW_PASSWORD })).status;
}

/** Espera a que lleguen `count` emails con enlace y devuelve sus tokens. */
function tokensSentTo(email: string, count: number): Promise<string[]> {
  return vi.waitFor(() => {
    const tokens = app.sentEmails
      .filter((item) => item.to === email)
      .flatMap((item) => /#token=(\S+)/.exec(item.text)?.[1] ?? []);
    expect(tokens).toHaveLength(count);
    return tokens;
  });
}

it("cambia la contraseña y cierra las sesiones que estaban abiertas", async () => {
  const email = "olvido@ejemplo.com";
  const cookie = await signUp(email);
  expect((await app.request("dishes", { cookie })).status).toBe(403);

  await requestReset(email);
  const [token] = await tokensSentTo(email, 1);
  expect(await choosePassword(token)).toBe(200);

  expect(await signInStatus(email, OLD_PASSWORD)).toBe(401);
  expect(await signInStatus(email, NEW_PASSWORD)).toBe(200);
  expect((await app.request("dishes", { cookie })).status).toBe(401);
});

it("responde lo mismo si el email no tiene cuenta, y no manda nada", async () => {
  const email = "existe@ejemplo.com";
  await signUp(email);

  const known = await requestReset(email);
  const unknown = await requestReset("no.existe@ejemplo.com");

  expect(unknown.status).toBe(known.status);
  expect(await unknown.text()).toBe(await known.text());
  await tokensSentTo(email, 1);
  await tokensSentTo("no.existe@ejemplo.com", 0);
});

it("en Vercel, pide que la función siga encendida hasta que salga el email", async () => {
  const email = "vercel@ejemplo.com";
  await signUp(email);
  vi.mocked(waitUntil).mockClear();

  await requestReset(email);

  expect(waitUntil).toHaveBeenCalledOnce();
  await vi.mocked(waitUntil).mock.calls[0]?.[0];
  expect(app.sentEmails.filter((item) => item.to === email)).toHaveLength(1);
});

it("al usar un enlace, los otros de esa persona dejan de servir", async () => {
  const email = "dos.enlaces@ejemplo.com";
  await signUp(email);
  await requestReset(email);
  await requestReset(email);
  const [first, second] = await tokensSentTo(email, 2);

  expect(await choosePassword(first)).toBe(200);
  expect(await choosePassword(second)).toBe(400);
});

it("no le devuelve la entrada a quien se le quitó el acceso", async () => {
  const email = "ex.equipo@ejemplo.com";
  await post("staff", { name: "Sofía", email, role: "counter" }, app.adminCookie);
  await tokensSentTo(email, 1);
  const staff = (await (await app.request("staff", { cookie: app.adminCookie })).json()) as {
    id: string;
    email: string;
  }[];
  const id = staff.find((member) => member.email === email)?.id;
  await app.request(`staff/${id}`, { method: "DELETE", cookie: app.adminCookie });

  await requestReset(email);
  // El segundo pedido sirve de referencia: cuando llega su email, el primero ya tuvo tiempo.
  await requestReset("admin.recuperar@ejemplo.com");
  await tokensSentTo("admin.recuperar@ejemplo.com", 1);

  await tokensSentTo(email, 1);
});
