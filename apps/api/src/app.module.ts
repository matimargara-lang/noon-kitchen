import { Module, StandardSchemaValidationPipe, type DynamicModule } from "@nestjs/common";
import { APP_PIPE } from "@nestjs/core";
import { HealthModule } from "./health/health.module.js";
import { CatalogModule } from "./modules/catalog/index.js";
import { DemoModule } from "./modules/demo/index.js";
import { IdentityModule } from "./modules/identity/index.js";
import { NotificationsModule } from "./modules/notifications/index.js";
import { OrdersModule } from "./modules/orders/index.js";
import { PaymentsModule } from "./modules/payments/index.js";
import { ReportsModule } from "./modules/reports/index.js";
import type { Env } from "./shared/config/env.js";
import { DatabaseModule } from "./shared/database/index.js";

/** Módulo raíz: reúne a todos los demás. */
@Module({
  imports: [
    DatabaseModule,
    HealthModule,
    IdentityModule,
    CatalogModule,
    PaymentsModule,
    NotificationsModule,
    OrdersModule,
    ReportsModule,
  ],
  // Valida cada dato que declara su esquema: `@Body({ schema })`.
  providers: [{ provide: APP_PIPE, useClass: StandardSchemaValidationPipe }],
})
export class AppModule {
  /** Suma la demo solo si está prendida: apagada, sus rutas no existen. */
  static register({ DEMO_MODE }: Pick<Env, "DEMO_MODE">): DynamicModule {
    return { module: AppModule, imports: DEMO_MODE ? [DemoModule] : [] };
  }
}
