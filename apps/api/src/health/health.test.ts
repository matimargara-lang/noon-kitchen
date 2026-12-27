import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterAll, beforeAll, expect, it } from "vitest";
import { AppModule } from "../app.module.js";

let app: INestApplication;

beforeAll(async () => {
  const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = testingModule.createNestApplication();
  await app.listen(0);
});

afterAll(async () => {
  await app.close();
});

it("responde que la aplicación está funcionando", async () => {
  const response = await fetch(`${await app.getUrl()}/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", name: "Noon Kitchen" });
});
