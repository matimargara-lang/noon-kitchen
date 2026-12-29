import type { StaffInvitation, StaffMember } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { InviteForm } from "./InviteForm.js";
import { fetchStaff, inviteAgain, inviteMember, removeMember } from "./staff-api.js";
import { StaffList } from "./StaffList.js";

/** Cuentas de mostrador y cocina (RF-04). */
export function StaffSection() {
  const { loaded, reload } = useLoaded(fetchStaff);
  const { notice, problem, isBusy, apply } = useChange();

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
    <section className="lg:row-span-4 lg:grid lg:grid-rows-subgrid">
      <SectionTitle>Equipo</SectionTitle>
      <p className="mt-4">
        Quienes atienden el mostrador o cocinan entran con su propia cuenta. Invitá a cada persona
        con su email.
      </p>
      <div className="mt-6 grid">
        <InviteForm isBusy={isBusy} onInvite={handleInvite} />
      </div>
      <div>
        <ChangeMessages notice={notice} problem={problem} />
        <div className="mt-6">
          <LoadedContent
            loaded={loaded}
            loadingText="Cargando equipo…"
            problemText="No pudimos traer el equipo."
            onRetry={reload}
          >
            {(members) => (
              <StaffList
                members={members}
                isBusy={isBusy}
                onInviteAgain={(member) => void handleInviteAgain(member)}
                onRemove={(member) => void handleRemove(member)}
              />
            )}
          </LoadedContent>
        </div>
      </div>
    </section>
  );
}
