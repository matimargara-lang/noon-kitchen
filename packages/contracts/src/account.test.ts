import { expect, it } from "vitest";
import { newAccountSchema } from "./account.js";

it("acepta los datos y deja el email en minúsculas", () => {
  const account = { name: " Ana ", email: " Ana@Mail.com ", password: "12345678" };

  expect(newAccountSchema.parse(account)).toEqual({
    name: "Ana",
    email: "ana@mail.com",
    password: "12345678",
  });
});

it("rechaza una contraseña de menos de 8 caracteres", () => {
  const account = { name: "Ana", email: "ana@mail.com", password: "1234567" };

  expect(newAccountSchema.safeParse(account).success).toBe(false);
});

it("descarta el rol si alguien intenta mandarlo", () => {
  const account = { name: "Ana", email: "ana@mail.com", password: "12345678", role: "admin" };

  expect(newAccountSchema.parse(account)).not.toHaveProperty("role");
});
