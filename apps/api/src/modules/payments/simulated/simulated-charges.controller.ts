import {
  simulatedDecisionSchema,
  type SimulatedCharge,
  type SimulatedDecision,
} from "@noon-kitchen/contracts";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Put } from "@nestjs/common";
import { z } from "zod";
import { AllowRoles } from "../../../shared/auth/index.js";
import { SimulatedChargesService } from "./simulated-charges.service.js";

/**
 * Pantalla de pago simulada. Como en un proveedor real, paga quien tiene el enlace: su id no se
 * puede adivinar y no muestra datos de la compra. Se saca cuando se cobre con un proveedor real.
 */
@AllowRoles("customer")
@Controller("simulated-charges")
export class SimulatedChargesController {
  constructor(private readonly simulatedChargesService: SimulatedChargesService) {}

  @Get(":id")
  async find(@Param("id", { schema: z.uuid() }) id: string): Promise<SimulatedCharge> {
    return this.simulatedChargesService.find(id);
  }

  @Put(":id/decision")
  @HttpCode(HttpStatus.NO_CONTENT)
  async decide(
    @Param("id", { schema: z.uuid() }) id: string,
    @Body({ schema: simulatedDecisionSchema }) decision: SimulatedDecision,
  ): Promise<void> {
    await this.simulatedChargesService.decide(id, decision, new Date());
  }
}
