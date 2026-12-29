import type { NestExpressApplication } from "@nestjs/platform-express";

/** Lugar para una foto de plato en base64 y el resto de sus datos. Sin esto, el límite es de 100 KB. */
const MAX_JSON_SIZE = "300kb";

/** Ajustes de la aplicación. Los tests usan los mismos que la versión publicada. */
export function configureApp(app: NestExpressApplication): void {
  app.setGlobalPrefix("api");
  app.useBodyParser("json", { limit: MAX_JSON_SIZE });
  app.enableShutdownHooks();
}
