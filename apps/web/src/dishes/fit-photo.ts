/** Medida de las fotos guardadas: alcanza para una tarjeta en una pantalla de alta definición. */
export const PHOTO_WIDTH = 960;
export const PHOTO_HEIGHT = 720;

interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Parte central de una imagen con la proporción de las fotos guardadas. */
export function findCenterArea(imageWidth: number, imageHeight: number): Area {
  const scale = Math.min(imageWidth / PHOTO_WIDTH, imageHeight / PHOTO_HEIGHT);
  const width = Math.round(PHOTO_WIDTH * scale);
  const height = Math.round(PHOTO_HEIGHT * scale);
  return {
    x: Math.floor((imageWidth - width) / 2),
    y: Math.floor((imageHeight - height) / 2),
    width,
    height,
  };
}
