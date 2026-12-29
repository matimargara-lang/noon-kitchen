import { getPhotoUrl } from "./photo-url.js";

/** Foto de un plato en una lista. El nombre está al lado, así que los lectores de pantalla la saltean. */
export function DishPhoto({ photoId }: { photoId: string | null }) {
  if (photoId === null) {
    return (
      <p className="grid aspect-4/3 place-items-center rounded-xl border border-dashed border-line p-1 text-center text-sm font-semibold text-danger">
        Falta la foto
      </p>
    );
  }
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
