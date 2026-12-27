import { Injectable } from "@nestjs/common";

/** Estado de la aplicación, para saber si está funcionando. */
export interface HealthStatus {
  status: "ok";
  name: string;
}

@Injectable()
export class HealthService {
  check(): HealthStatus {
    return { status: "ok", name: "Noon Kitchen" };
  }
}
