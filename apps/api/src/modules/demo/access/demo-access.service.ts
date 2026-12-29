import { randomUUID } from "node:crypto";
import type { DemoRole } from "@noon-kitchen/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { and, eq } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { GuestAccounts } from "../../identity/index.js";
import { demoAccounts } from "./demo-accounts.schema.js";

const GUEST_NAMES: Record<DemoRole, string> = {
  customer: "Cliente de prueba",
  admin: "Admin de prueba",
};

/** Entrar a la demo con un rol, sin registrarse (RF-80). */
@Injectable()
export class DemoAccessService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly guestAccounts: GuestAccounts,
  ) {}

  /**
   * Inicia sesión con ese rol y devuelve las cookies. Cada visitante tiene sus propias cuentas: no
   * ve los pedidos de otro. `currentUserId` es quien ya estaba usando la demo, si había alguien.
   */
  async enter(role: DemoRole, currentUserId: string | null): Promise<string[]> {
    const visitorId = (await this.findVisitorId(currentUserId)) ?? randomUUID();
    const userId =
      (await this.findUserId(visitorId, role)) ?? (await this.createAccount(visitorId, role));
    return this.guestAccounts.signIn(userId);
  }

  private async findVisitorId(userId: string | null): Promise<string | null> {
    if (userId === null) return null;
    const [account] = await this.database
      .select({ visitorId: demoAccounts.visitorId })
      .from(demoAccounts)
      .where(eq(demoAccounts.userId, userId));
    return account?.visitorId ?? null;
  }

  private async findUserId(visitorId: string, role: DemoRole): Promise<string | null> {
    const [account] = await this.database
      .select({ userId: demoAccounts.userId })
      .from(demoAccounts)
      .where(and(eq(demoAccounts.visitorId, visitorId), eq(demoAccounts.role, role)));
    return account?.userId ?? null;
  }

  private async createAccount(visitorId: string, role: DemoRole): Promise<string> {
    const userId = await this.guestAccounts.create({ name: GUEST_NAMES[role], role });
    await this.database.insert(demoAccounts).values({ visitorId, role, userId });
    return userId;
  }
}
