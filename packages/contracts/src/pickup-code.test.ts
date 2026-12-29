import { expect, it } from "vitest";
import { pickupCodeSchema } from "./pickup-code.js";

it.each(["BCD234", "bcd 234", " BCD-234 "])("entiende «%s» como el mismo código", (text) => {
  expect(pickupCodeSchema.parse(text)).toBe("BCD234");
});

it.each(["", "BCD23", "BCD2345", "ACD234", "BCD230"])("rechaza «%s»", (text) => {
  expect(pickupCodeSchema.safeParse(text).success).toBe(false);
});
