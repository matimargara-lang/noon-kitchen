import { pickupSettingsSchema } from "@noon-kitchen/contracts";
import { expect, it } from "vitest";
import { describeSlots, readPickupForm } from "./pickup-form.js";

const HOURS = { opensAt: "11:30", closesAt: "15:00" };

it("cuenta cuántos turnos y pedidos entran en un día", () => {
  expect(describeSlots({ ...HOURS, slotMinutes: 15, slotCapacity: 4 })).toBe(
    "14 turnos por día, el primero a las 11:30 y el último a las 14:45: hasta 56 pedidos.",
  );
});

it("lo cuenta en singular si hay un solo turno", () => {
  const settings = { opensAt: "12:00", closesAt: "13:00", slotMinutes: 60, slotCapacity: 1 };

  expect(describeSlots(settings)).toBe("1 turno por día, a las 12:00: 1 pedido.");
});

it("un campo vacío no pasa como válido", () => {
  const form = new FormData();
  form.append("opensAt", "11:30");
  form.append("closesAt", "15:00");
  form.append("slotMinutes", "15");
  form.append("slotCapacity", "");

  expect(pickupSettingsSchema.safeParse(readPickupForm(form)).success).toBe(false);
});
