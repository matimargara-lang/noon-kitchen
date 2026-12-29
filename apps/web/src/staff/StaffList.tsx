import type { StaffMember } from "@noon-kitchen/contracts";
import { Button } from "../ui/Button.js";
import { ROLE_NAMES } from "./role-names.js";

const STATUS_NAMES: Record<StaffMember["status"], string> = {
  invited: "Todavía no eligió su contraseña",
  active: "Puede entrar",
  removed: "Sin acceso",
};

interface StaffListProps {
  members: StaffMember[];
  isBusy: boolean;
  onInviteAgain: (member: StaffMember) => void;
  onRemove: (member: StaffMember) => void;
}

export function StaffList({ members, isBusy, onInviteAgain, onRemove }: StaffListProps) {
  if (members.length === 0) return <p>Todavía no invitaste a nadie.</p>;
  return (
    <ul className="divide-y divide-rule">
      {members.map((member) => (
        <li
          key={member.id}
          className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3"
        >
          <div className="min-w-0 break-words">
            <p className="font-bold">
              {member.name} · {ROLE_NAMES[member.role]}
            </p>
            <p>{member.email}</p>
            <p className="text-sm text-muted">{STATUS_NAMES[member.status]}</p>
          </div>
          <div className="flex gap-5">
            {member.status !== "active" && (
              <Button
                variant="text"
                disabled={isBusy}
                onClick={() => onInviteAgain(member)}
                aria-label={`Invitar de nuevo a ${member.name}`}
              >
                Invitar de nuevo
              </Button>
            )}
            {member.status !== "removed" && (
              <Button
                variant="text"
                disabled={isBusy}
                onClick={() => onRemove(member)}
                aria-label={`Quitar acceso a ${member.name}`}
              >
                Quitar acceso
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
