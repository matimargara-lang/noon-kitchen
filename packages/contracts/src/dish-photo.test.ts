import { expect, it } from "vitest";
import { dishPhotoSchema, MAX_PHOTO_KB } from "./dish-photo.js";

const JPEG_BYTES = [0xff, 0xd8, 0xff];

function createPhoto(size: number, start = JPEG_BYTES): string {
  const bytes = new Uint8Array(size);
  bytes.set(start);
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}

it("acepta un JPEG del tamaño máximo y rechaza uno más grande", () => {
  const maxBytes = MAX_PHOTO_KB * 1024;

  expect(dishPhotoSchema.safeParse(createPhoto(maxBytes)).success).toBe(true);
  expect(dishPhotoSchema.safeParse(createPhoto(maxBytes + 3)).success).toBe(false);
});

it("rechaza otro tipo de archivo, aunque se llame foto.jpg", () => {
  const PNG_BYTES = [0x89, 0x50, 0x4e, 0x47];

  expect(dishPhotoSchema.safeParse(createPhoto(100, PNG_BYTES)).success).toBe(false);
  expect(dishPhotoSchema.safeParse(btoa("<svg onload='alert(1)'/>")).success).toBe(false);
});

it("rechaza un texto que no es base64", () => {
  expect(dishPhotoSchema.safeParse("/9j/ esto no es una foto").success).toBe(false);
});
