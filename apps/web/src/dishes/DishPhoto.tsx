import { getPhotoUrl } from "./photo-url.js";

/** Foto de un plato. El nombre está siempre al lado, así que los lectores de pantalla la saltean. */
export function DishPhoto({ photoId }: { photoId: string }) {
  return (
    <img
      src={getPhotoUrl(photoId)}
      alt=""
      width={960}
      height={720}
      loading="lazy"
      className="aspect-4/3 w-full rounded-xl bg-quiet object-cover"
    />
  );
}
