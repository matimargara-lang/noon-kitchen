import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module.js";
import { configureApp } from "./configure-app.js";
import { readEnv } from "./shared/config/env.js";
import { startTasks } from "./start-tasks.js";

async function bootstrap(): Promise<void> {
  const env = readEnv();
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(env));
  configureApp(app);
  await app.listen(env.API_PORT);
  if (!env.VERCEL) startTasks(app);
}

await bootstrap();
