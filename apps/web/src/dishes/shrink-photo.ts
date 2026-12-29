import { dishPhotoSchema } from "@noon-kitchen/contracts";
import { findCenterArea, PHOTO_HEIGHT, PHOTO_WIDTH } from "./fit-photo.js";

/** De mejor a peor: se usa la primera que entre en el tamaño máximo. */
const QUALITIES = [0.85, 0.75, 0.6, 0.45];

/**
 * Recorta y achica una foto, y la devuelve como JPEG en base64. `null` si no se puede leer.
 * Al dibujarla de nuevo se pierden los datos ocultos del original, como el lugar donde se sacó.
 */
export async function shrinkPhoto(file: File): Promise<string | null> {
  let image: ImageBitmap;
  try {
    image = await createImageBitmap(file);
  } catch {
    return null;
  }

  const canvas = document.createElement("canvas");
  canvas.width = PHOTO_WIDTH;
  canvas.height = PHOTO_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;

  // JPEG no tiene transparencia: sin fondo, lo transparente saldría negro.
  context.fillStyle = "white";
  context.fillRect(0, 0, PHOTO_WIDTH, PHOTO_HEIGHT);
  context.imageSmoothingQuality = "high";
  const { x, y, width, height } = findCenterArea(image.width, image.height);
  context.drawImage(image, x, y, width, height, 0, 0, PHOTO_WIDTH, PHOTO_HEIGHT);
  image.close();

  for (const quality of QUALITIES) {
    const [, base64] = canvas.toDataURL("image/jpeg", quality).split(",");
    if (dishPhotoSchema.safeParse(base64).success) return base64 ?? null;
  }
  return null;
}
