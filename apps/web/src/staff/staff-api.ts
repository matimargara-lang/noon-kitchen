import { staffMemberSchema, type StaffInvitation, type StaffMember } from "@noon-kitchen/contracts";
import { z } from "zod";
import { fetchJson } from "../api/fetch-json.js";
import { sendJson } from "../api/send-json.js";

export async function fetchStaff(signal?: AbortSignal): Promise<StaffMember[]> {
  return fetchJson("staff", z.array(staffMemberSchema), signal);
}

export async function inviteMember(invitation: StaffInvitation): Promise<void> {
  await sendJson({ method: "POST", path: "staff", body: invitation });
}

export async function inviteAgain(id: string): Promise<void> {
  await sendJson({ method: "POST", path: `staff/${id}/invitation` });
}

export async function removeMember(id: string): Promise<void> {
  await sendJson({ method: "DELETE", path: `staff/${id}` });
}
