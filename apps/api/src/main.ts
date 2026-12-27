import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { readEnv } from "./shared/config/env.js";

async function bootstrap(): Promise<void> {
  const env = readEnv();
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  await app.listen(env.API_PORT);
}

await bootstrap();
