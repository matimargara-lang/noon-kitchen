import { afterEach, expect, it, vi } from "vitest";
import { fetchCurrentUser, signIn, signUp } from "./session-api.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubApiResponse(body: unknown, status: number): void {
  vi.stubGlobal("fetch", async () => Response.json(body, { status }));
}

const CREDENTIALS = { email: "ana@ejemplo.com", password: "contraseña-de-prueba" };

it("devuelve quién inició sesión", async () => {
  const user = { name: "Ana", email: "ana@ejemplo.com", role: "customer" };
  stubApiResponse({ session: { id: "1" }, user }, 200);

  expect(await fetchCurrentUser()).toEqual(user);
});

it("devuelve null si nadie inició sesión", async () => {
  stubApiResponse(null, 200);

  expect(await fetchCurrentUser()).toBeNull();
});

it("no aclara si lo que está mal es el email o la contraseña", async () => {
  stubApiResponse({ code: "INVALID_EMAIL_OR_PASSWORD" }, 401);

  await expect(signIn(CREDENTIALS)).rejects.toThrow("El email o la contraseña no son correctos.");
});

it("avisa si ya hay una cuenta con ese email", async () => {
  stubApiResponse({ code: "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" }, 422);

  await expect(signUp({ name: "Ana", ...CREDENTIALS })).rejects.toThrow(
    "Ya existe una cuenta con ese email.",
  );
});

it("no muestra detalles internos si la API falla", async () => {
  stubApiResponse({ message: "relation users does not exist" }, 500);

  await expect(signIn(CREDENTIALS)).rejects.toThrow(/^No pudimos conectarnos/);
});

it("avisa si no hay conexión", async () => {
  vi.stubGlobal("fetch", async () => {
    throw new TypeError("Failed to fetch");
  });

  await expect(signIn(CREDENTIALS)).rejects.toThrow(/^No pudimos conectarnos/);
});
