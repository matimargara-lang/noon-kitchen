import { Module } from "@nestjs/common";
import { IdentityModule } from "../identity/index.js";
import { DemoAccessController } from "./access/demo-access.controller.js";
import { DemoAccessService } from "./access/demo-access.service.js";

/** Lo que solo existe en la versión pública de prueba (D-18). Con `DEMO_MODE` apagado, no se carga. */
@Module({
  imports: [IdentityModule],
  controllers: [DemoAccessController],
  providers: [DemoAccessService],
})
export class DemoModule {}
