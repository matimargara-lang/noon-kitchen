import { z } from "zod";
import { newAccountSchema } from "./account.js";

/** Roles que se dan por invitación. El administrador se crea por comando, y el cliente se registra solo. */
export const STAFF_ROLES = ["counter", "kitchen"] as const;

const staffRoleSchema = z.enum(STAFF_ROLES, "Elegí dónde trabaja.");

export type StaffRole = z.infer<typeof staffRoleSchema>;

/** Datos para invitar a alguien al equipo. Sin contraseña: la elige esa persona. */
export const staffInvitationSchema = newAccountSchema
  .pick({ name: true, email: true })
  .extend({ role: staffRoleSchema });

export type StaffInvitation = z.infer<typeof staffInvitationSchema>;

/** Alguien del equipo, como lo ve el administrador. */
export const staffMemberSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  /** `invited`: todavía no eligió su contraseña. `removed`: ya no puede entrar. */
  status: z.enum(["invited", "active", "removed"]),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;

/** Contraseña elegida desde un enlace enviado por email. */
export const newPasswordSchema = newAccountSchema.pick({ password: true });

export type NewPassword = z.infer<typeof newPasswordSchema>;
