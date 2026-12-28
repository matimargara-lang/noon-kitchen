import type { StaffInvitation, StaffMember } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { useChange } from "../ui/use-change.js";
import { InviteForm } from "./InviteForm.js";
import { ROLE_NAMES } from "./role-names.js";
import { fetchStaff, inviteAgain, inviteMember, removeMember } from "./staff-api.js";

const STATUS_NAMES: Record<StaffMember["status"], string> = {
  invited: "Todavía no eligió su contraseña",
  active: "Puede entrar",
  removed: "Sin acceso",
};

const ACTION_STYLE = "min-h-11 font-medium text-brand underline disabled:opacity-60";

/** Pantalla del administrador para las cuentas de mostrador y cocina (RF-04). */
export function StaffPage() {
  const { loaded, reload } = useLoaded(fetchStaff);
  const { notice, problem, isBusy, apply } = useChange();

  if (loaded.status === "loading") return <p role="status">Cargando equipo…</p>;
  if (loaded.status === "error") {
    return <LoadProblem message="No pudimos traer el equipo." onRetry={() => void reload()} />;
  }

  function handleInvite(invitation: StaffInvitation): Promise<boolean> {
    return apply(async () => {
      await inviteMember(invitation);
      await reload();
    }, `Le enviamos la invitación a ${invitation.email}.`);
  }

  async function handleInviteAgain({ id, email }: StaffMember): Promise<void> {
    await apply(async () => {
      await inviteAgain(id);
      await reload();
    }, `Le enviamos otra invitación a ${email}. La anterior ya no sirve.`);
  }

  async function handleRemove({ id, name }: StaffMember): Promise<void> {
    if (!window.confirm(`¿Quitarle el acceso a ${name}? Si está usando la web, se le cierra.`)) {
      return;
    }
    await apply(async () => {
      await removeMember(id);
      await reload();
    }, `${name} ya no puede entrar.`);
  }

  return (
    <>
      <title>Equipo · Noon Kitchen</title>
      <h1 className="text-2xl font-semibold">Equipo</h1>
      <InviteForm isBusy={isBusy} onInvite={handleInvite} />
      <ChangeMessages notice={notice} problem={problem} />
      <section className="mt-8">
        <h2 className="text-lg font-semibold">Personas</h2>
        {loaded.data.length > 0 ? (
          <ul className="mt-2 divide-y divide-line/40">
            {loaded.data.map((member) => (
              <li
                key={member.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3"
              >
                <div className="min-w-0 break-words">
                  <p className="font-medium">
                    {member.name} · {ROLE_NAMES[member.role]}
                  </p>
                  <p>{member.email}</p>
                  <p className="text-sm text-muted">{STATUS_NAMES[member.status]}</p>
                </div>
                <div className="flex gap-5">
                  {member.status !== "active" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleInviteAgain(member)}
                      aria-label={`Invitar de nuevo a ${member.name}`}
                      className={ACTION_STYLE}
                    >
                      Invitar de nuevo
                    </button>
                  )}
                  {member.status !== "removed" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRemove(member)}
                      aria-label={`Quitar el acceso a ${member.name}`}
                      className={ACTION_STYLE}
                    >
                      Quitar acceso
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">Todavía no invitaste a nadie.</p>
        )}
      </section>
    </>
  );
}
