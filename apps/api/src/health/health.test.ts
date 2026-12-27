import "reflect-metadata";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { afterEach, expect, it } from "vitest";
import { AppModule } from "../app.module.js";
import { createDatabase, DATABASE } from "../shared/database/index.js";

const UNREACHABLE_DATABASE_URL = "postgresql://noon:noon@127.0.0.1:1/noon_kitchen";

let app: INestApplication;

afterEach(async () => {
  await app.close();
});

it("responde que la aplicación está funcionando", async () => {
  const testingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = testingModule.createNestApplication();
  await app.listen(0);

  const response = await fetch(`${await app.getUrl()}/health`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", name: "Noon Kitchen" });
});

it("avisa con un 503 si la base no responde", async () => {
  const testingModule = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(DATABASE)
    .useValue(createDatabase(UNREACHABLE_DATABASE_URL))
    .compile();
  app = testingModule.createNestApplication();
  await app.listen(0);

  const response = await fetch(`${await app.getUrl()}/health`);

  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ status: "database_down", name: "Noon Kitchen" });
});
