import { expect, it } from "vitest";
import { describePhotoProblem } from "./photo-choice.js";

it("exige una foto solo si el plato todavía no tiene", () => {
  expect(describePhotoProblem({ kind: "none" }, false)).toBe("Subí una foto del plato.");
  expect(describePhotoProblem({ kind: "none" }, true)).toBeNull();
});

it("no deja pasar un archivo que no se pudo leer, aunque el plato ya tenga foto", () => {
  expect(describePhotoProblem({ kind: "unreadable" }, true)).toContain("No pudimos leer");
});

it("no deja guardar mientras la foto se está cargando", () => {
  expect(describePhotoProblem({ kind: "reading" }, true)).not.toBeNull();
});
