import { z } from "zod";

const BYTES_PER_KB = 1024;

/** Alcanza para una foto de tarjeta. La web la achica antes de enviarla. */
export const MAX_PHOTO_KB = 200;

/** En base64, cada 3 bytes ocupan 4 letras. */
const MAX_BASE64_LENGTH = Math.ceil((MAX_PHOTO_KB * BYTES_PER_KB) / 3) * 4;

/** Todos los JPEG empiezan con los mismos tres bytes, que en base64 se escriben así. */
const JPEG_START = "/9j/";

/**
 * Foto de un plato: un JPEG en base64. Se mira el contenido y no el nombre del archivo,
 * que se puede cambiar. No es WebP porque Safari no puede crearlo al achicar la foto.
 */
export const dishPhotoSchema = z
  .base64("La foto no se pudo leer.")
  .max(MAX_BASE64_LENGTH, `La foto admite hasta ${MAX_PHOTO_KB} KB.`)
  .startsWith(JPEG_START, "La foto tiene que ser JPEG.");
