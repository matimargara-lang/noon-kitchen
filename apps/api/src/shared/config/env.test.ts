import { expect, it } from "vitest";
import { readEnv } from "./env.js";

const DATABASE_URL = "postgresql://noon:secreto@localhost:5432/noon_kitchen";
const BETTER_AUTH_SECRET = "clave-solo-para-los-tests-0123456789";

it("usa las direcciones de desarrollo si no se indican otras", () => {
  expect(readEnv({ DATABASE_URL, BETTER_AUTH_SECRET })).toMatchObject({
    API_PORT: 3000,
    WEB_URL: "http://localhost:5173",
  });
});

it("deja el modo demo apagado si no se lo prende", () => {
  const env = { DATABASE_URL, BETTER_AUTH_SECRET };

  expect(readEnv(env).DEMO_MODE).toBe(false);
  expect(readEnv({ ...env, DEMO_MODE: "true" }).DEMO_MODE).toBe(true);
});

it("en Vercel usa la dirección pública del proyecto", () => {
  const env = {
    DEMO_MODE: "true",
    DATABASE_URL,
    BETTER_AUTH_SECRET,
    CRON_SECRET: "clave-de-las-tareas",
    VERCEL: "1",
    VERCEL_PROJECT_PRODUCTION_URL: "noon-kitchen.vercel.app",
  };

  expect(readEnv(env).WEB_URL).toBe("https://noon-kitchen.vercel.app");
  expect(readEnv({ ...env, WEB_URL: "https://viandas.example" }).WEB_URL).toBe(
    "https://viandas.example",
  );
});

it("en Vercel no arranca sin la clave de las tareas", () => {
  expect(() => readEnv({ DATABASE_URL, BETTER_AUTH_SECRET, VERCEL: "1" })).toThrow("CRON_SECRET");
});

it("Mercado Pago necesita sus dos claves, una dirección https y la demo apagada", () => {
  const keys = { MERCADO_PAGO_ACCESS_TOKEN: "cobrar", MERCADO_PAGO_WEBHOOK_SECRET: "firmar" };
  const env = { DATABASE_URL, BETTER_AUTH_SECRET, WEB_URL: "https://viandas.example", ...keys };

  expect(readEnv(env)).toMatchObject(keys);
  expect(() => readEnv({ ...env, MERCADO_PAGO_WEBHOOK_SECRET: undefined })).toThrow("van juntas");
  expect(() => readEnv({ ...env, WEB_URL: "http://localhost:5173" })).toThrow("https");
  expect(() => readEnv({ ...env, DEMO_MODE: "true" })).toThrow("DEMO_MODE");
});

it("Resend necesita su clave y un remitente con nombre", () => {
  const keys = { RESEND_API_KEY: "enviar", EMAIL_FROM: "Noon Kitchen <avisos@ejemplo.com>" };
  const env = { DATABASE_URL, BETTER_AUTH_SECRET, ...keys };

  expect(readEnv(env)).toMatchObject(keys);
  expect(() => readEnv({ ...env, EMAIL_FROM: undefined })).toThrow("van juntas");
  expect(() => readEnv({ ...env, EMAIL_FROM: "avisos" })).toThrow("EMAIL_FROM");
});

it("publicada con cuentas reales, no arranca sin Resend", () => {
  const env = { DATABASE_URL, BETTER_AUTH_SECRET, VERCEL: "1", CRON_SECRET: "x".repeat(16) };

  expect(() => readEnv(env)).toThrow("RESEND_API_KEY");
  expect(readEnv({ ...env, DEMO_MODE: "true" }).DEMO_MODE).toBe(true);
});

it("no arranca con una clave de sesión corta", () => {
  expect(() => readEnv({ DATABASE_URL, BETTER_AUTH_SECRET: "corta" })).toThrow(
    "BETTER_AUTH_SECRET",
  );
});

it("no arranca sin la dirección de la base y dice cuál falta", () => {
  expect(() => readEnv({})).toThrow("DATABASE_URL");
});

it("no muestra el valor de una variable inválida", () => {
  expect(() => readEnv({ DATABASE_URL: "mysql://noon:secreto@localhost/db" })).toThrow(
    /^(?!.*secreto).*DATABASE_URL/,
  );
});
