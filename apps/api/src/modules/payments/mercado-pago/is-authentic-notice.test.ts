import { expect, it } from "vitest";
import { isAuthenticNotice } from "./is-authentic-notice.js";

/**
 * Los datos son los de los tests del SDK oficial, y la firma se calculó aparte, con `openssl`: así
 * el test no repite la cuenta que está probando.
 */
const NOTICE = {
  signature: "ts=1742505638683,v1=633f91233312dd391ec75fa0bea539cfc2d6c4918873305b84a96cc1c58db71c",
  requestId: "2066ca19-c6f1-498a-be75-1923005edd06",
  dataId: "ord01jq4s4ky8hwq6na5pxb65b3d3",
  secret: "your_secret_key_here",
};

it("acepta un aviso firmado con la clave", () => {
  expect(isAuthenticNotice(NOTICE)).toBe(true);
});

it.each([
  ["de otro pago", { dataId: "123" }],
  ["de otro envío", { requestId: "otro" }],
  ["firmado con otra clave", { secret: "otra" }],
  ["con otra hora", { signature: NOTICE.signature.replace("ts=1", "ts=2") }],
  ["sin firma", { signature: undefined }],
  ["con una firma vacía", { signature: "ts=1742505638683,v1=" }],
  ["con cualquier texto como firma", { signature: "esto no es una firma" }],
])("rechaza un aviso %s", (_name, change) => {
  expect(isAuthenticNotice({ ...NOTICE, ...change })).toBe(false);
});
