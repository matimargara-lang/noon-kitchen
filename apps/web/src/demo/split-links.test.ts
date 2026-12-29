import { expect, it } from "vitest";
import { splitLinks } from "./split-links.js";

it("separa cada dirección del texto que la rodea", () => {
  expect(splitLinks("Tus pedidos:\nhttps://local.example/mis-pedidos\n\nGracias.")).toEqual([
    { text: "Tus pedidos:\n", isLink: false },
    { text: "https://local.example/mis-pedidos", isLink: true },
    { text: "\n\nGracias.", isLink: false },
  ]);
});

it("no convierte en enlace otra clase de dirección", () => {
  expect(splitLinks("javascript:alert(1)")).toEqual([
    { text: "javascript:alert(1)", isLink: false },
  ]);
});
