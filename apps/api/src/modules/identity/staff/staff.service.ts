import { STAFF_ROLES, type StaffInvitation, type StaffMember } from "@noon-kitchen/contracts";
import { ConflictException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, asc, eq, inArray } from "drizzle-orm";
import { DATABASE, type Database } from "../../../shared/database/index.js";
import { EMAIL_SENDER, type EmailSender } from "../../notifications/index.js";
import { credentials, sessions, users } from "../accounts/accounts.schema.js";
import { isNotGuest } from "../accounts/guest-accounts.service.js";
import { PasswordLinks } from "./password-links.js";

const INVITATION_HOURS = 48;
const MS_PER_HOUR = 60 * 60 * 1000;

/** Cuentas de mostrador y cocina (RF-04). */
@Injectable()
export class StaffService {
  constructor(
    @Inject(DATABASE) private readonly database: Database,
    @Inject(EMAIL_SENDER) private readonly emailSender: EmailSender,
    private readonly passwordLinks: PasswordLinks,
  ) {}

  async list(): Promise<StaffMember[]> {
    const rows = await this.database
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        credentialId: credentials.id,
      })
      .from(users)
      .leftJoin(credentials, eq(credentials.userId, users.id))
      .where(and(inArray(users.role, STAFF_ROLES), isNotGuest()))
      .orderBy(asc(users.name));

    return rows.flatMap(({ id, name, email, role, isActive, credentialId }) => {
      const staffRole = STAFF_ROLES.find((candidate) => candidate === role);
      if (!staffRole) return [];
      const status = !isActive ? "removed" : credentialId === null ? "invited" : "active";
      return [{ id, name, email, role: staffRole, status }];
    });
  }

  /** Crea la cuenta sin contraseña y manda el enlace para elegirla. */
  async invite({ name, email, role }: StaffInvitation): Promise<void> {
    const [user] = await this.database
      .insert(users)
      .values({ name, email, role })
      .onConflictDoNothing({ target: users.email })
      .returning({ id: users.id });
    if (!user) throw new ConflictException(`Ya existe una cuenta con el email ${email}.`);

    await this.sendInvitation({ id: user.id, name, email });
  }

  /** Manda otro enlace a quien todavía no entró, o a quien vuelve al equipo. */
  async inviteAgain(id: string): Promise<void> {
    const member = (await this.list()).find((candidate) => candidate.id === id);
    if (!member) throw new NotFoundException("Esa persona no está en el equipo.");
    if (member.status === "active") {
      throw new ConflictException(`${member.name} ya eligió su contraseña.`);
    }

    await this.database.update(users).set({ isActive: true }).where(eq(users.id, id));
    await this.sendInvitation(member);
  }

  /** Quita el acceso en el momento. La cuenta no se borra: vuelve si se la invita de nuevo. */
  async remove(id: string): Promise<void> {
    await this.database.transaction(async (transaction) => {
      const [user] = await transaction
        .update(users)
        .set({ isActive: false })
        .where(and(eq(users.id, id), inArray(users.role, STAFF_ROLES), isNotGuest()))
        .returning({ id: users.id });
      if (!user) throw new NotFoundException("Esa persona no está en el equipo.");

      await transaction.delete(credentials).where(eq(credentials.userId, id));
      await transaction.delete(sessions).where(eq(sessions.userId, id));
    });
    await this.passwordLinks.revoke(id);
  }

  private async sendInvitation(member: { id: string; name: string; email: string }): Promise<void> {
    const expiresAt = new Date(Date.now() + INVITATION_HOURS * MS_PER_HOUR);
    const link = await this.passwordLinks.create(member.id, expiresAt);
    await this.emailSender.send({
      to: member.email,
      subject: "Tu cuenta en Noon Kitchen",
      text: [
        `Hola, ${member.name}. Te sumaron al equipo de Noon Kitchen.`,
        `Elegí tu contraseña en este enlace:\n${link}`,
        `Sirve una sola vez y vence en ${INVITATION_HOURS} horas.`,
      ].join("\n\n"),
    });
  }
}
