import { and, eq } from "drizzle-orm";
import type { Database } from "../../../shared/database/index.js";
import type { EmailSender } from "../../notifications/index.js";
import { users } from "../accounts/accounts.schema.js";

/** Manda el enlace para cambiar la contraseña, salvo a quien se le quitó el acceso (RF-05). */
export async function sendPasswordReset(
  database: Database,
  emailSender: EmailSender,
  { userId, link }: { userId: string; link: string },
): Promise<void> {
  const [user] = await database
    .select({ name: users.name, email: users.email })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.isActive, true)));
  if (!user) return;

  await emailSender.send({
    to: user.email,
    subject: "Cambiar tu contraseña de Noon Kitchen",
    text: [
      `Hola, ${user.name}. Pediste cambiar tu contraseña.`,
      `Elegí una nueva en este enlace:\n${link}`,
      "Sirve una sola vez y vence en una hora.",
      "Si no lo pediste, ignorá este email: tu contraseña sigue siendo la misma.",
    ].join("\n\n"),
  });
}
