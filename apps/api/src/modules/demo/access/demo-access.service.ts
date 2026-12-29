import { randomUUID } from "node:crypto";
import type { DemoRole } from "@noon-kitchen/contracts";
import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { and, eq, gt } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { GuestAccounts } from "../../identity/index.js";
import { demoAccounts } from "./demo-accounts.schema.js";

const GUEST_NAMES: Record<DemoRole, string> = {
  customer: "Cliente de prueba",
  kitchen: "Cocina de prueba",
  counter: "Mostrador de prueba",
  admin: "Admin de prueba",
};

const MS_PER_MINUTE = 60_000;
/** Entre todos los visitantes. Sin un tope, un programa podría llenar la base gratuita con cuentas. */
const MAX_ACCOUNTS_PER_MINUTE = 20;

interface NewDemoAccount {
  visitorId: string;
  role: DemoRole;
  createdAt: Date;
}

interface DemoVisit {
  role: DemoRole;
  /** Quien ya estaba usando la demo, si había alguien. */
  currentUserId: string | null;
}

/** Entrar a la demo con un rol, sin registrarse (RF-80). */
@Injectable()
export class DemoAccessService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    private readonly guestAccounts: GuestAccounts,
  ) {}

  /**
   * Inicia sesión con ese rol y devuelve las cookies. Cada visitante tiene sus propias cuentas: no
   * ve los pedidos de otro.
   */
  async enter({ role, currentUserId }: DemoVisit, now: Date): Promise<string[]> {
    const visitorId = (await this.findVisitorId(currentUserId)) ?? randomUUID();
    const userId =
      (await this.findUserId(visitorId, role)) ??
      (await this.createAccount({ visitorId, role, createdAt: now }));
    return this.guestAccounts.signIn(userId);
  }

  /** Todas las cuentas de quien usa la demo. Si se registró en vez de elegir un rol, solo la suya. */
  async findAccountsOf(userId: string): Promise<string[]> {
    const visitorId = await this.findVisitorId(userId);
    if (visitorId === null) return [userId];
    const accounts = await this.database
      .select({ userId: demoAccounts.userId })
      .from(demoAccounts)
      .where(eq(demoAccounts.visitorId, visitorId));
    return accounts.map((account) => account.userId);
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

  private async createAccount(account: NewDemoAccount): Promise<string> {
    await this.checkAccountLimit(account.createdAt);
    const { role } = account;
    const userId = await this.guestAccounts.create({ name: GUEST_NAMES[role], role });
    await this.database.insert(demoAccounts).values({ ...account, userId });
    return userId;
  }

  private async checkAccountLimit(now: Date): Promise<void> {
    const aMinuteAgo = new Date(now.getTime() - MS_PER_MINUTE);
    const recentAccounts = await this.database.$count(
      demoAccounts,
      gt(demoAccounts.createdAt, aMinuteAgo),
    );
    if (recentAccounts >= MAX_ACCOUNTS_PER_MINUTE) {
      throw new HttpException("Entró mucha gente a la vez.", HttpStatus.TOO_MANY_REQUESTS);
    }
  }
}
