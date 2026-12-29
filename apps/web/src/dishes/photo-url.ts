/** Dirección de una foto. Cambia con cada foto nueva, así que el navegador puede guardarla. */
export function getPhotoUrl(photoId: string): string {
  return `/api/dish-photos/${photoId}`;
}
