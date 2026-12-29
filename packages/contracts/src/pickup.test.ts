import { expect, it } from "vitest";
import { getSlotTimes, pickupSettingsSchema, type PickupSettings } from "./pickup.js";

const SETTINGS: PickupSettings = {
  opensAt: "11:30",
  closesAt: "15:00",
  slotMinutes: 15,
  slotCapacity: 4,
};

function findMessage(changes: Partial<PickupSettings>): string | undefined {
  return pickupSettingsSchema.safeParse({ ...SETTINGS, ...changes }).error?.issues[0]?.message;
}

it("reparte el horario del local en 14 turnos, y el último termina al cerrar", () => {
  const times = getSlotTimes(SETTINGS);

  expect(times).toHaveLength(14);
  expect(times.slice(0, 3)).toEqual(["11:30", "11:45", "12:00"]);
  expect(times.at(-1)).toBe("14:45");
});

it("acepta la configuración inicial", () => {
  expect(findMessage({})).toBeUndefined();
});

it("rechaza una duración que deja un turno incompleto", () => {
  expect(findMessage({ slotMinutes: 20 })).toContain("no se reparte justo");
});

it("rechaza un horario que termina antes de empezar", () => {
  expect(findMessage({ closesAt: "11:15" })).toContain("después de la hora en que empieza");
});

it("no deja retirar antes de que cierren las reservas del día", () => {
  expect(findMessage({ opensAt: "10:30" })).toContain("Se reserva hasta las 11:00");
});

it("rechaza una hora mal escrita y un cupo vacío", () => {
  expect(findMessage({ closesAt: "25:00" })).toBe("Escribí una hora válida.");
  expect(findMessage({ slotCapacity: 0 })).toBe("Tiene que entrar al menos un pedido.");
});
