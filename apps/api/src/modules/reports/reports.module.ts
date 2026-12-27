import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/index.js";
import { OrdersModule } from "../orders/index.js";

/** Ventas, sobrantes y pedidos no retirados. */
@Module({
  imports: [CatalogModule, OrdersModule],
})
export class ReportsModule {}
