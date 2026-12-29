import { useId, type ChangeEvent } from "react";
import type { PhotoChoice } from "./photo-choice.js";
import { getPhotoUrl } from "./photo-url.js";
import { shrinkPhoto } from "./shrink-photo.js";

interface PhotoFieldProps {
  name: string;
  /** Foto que ya tiene el plato, o `null` si no tiene. */
  currentPhotoId: string | null;
  choice: PhotoChoice;
  error: string | null;
  onChange: (choice: PhotoChoice) => void;
}

/** Elige la foto del plato y muestra cómo queda, ya recortada. */
export function PhotoField({ name, currentPhotoId, choice, error, onChange }: PhotoFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const previewUrl = getPreviewUrl(choice, currentPhotoId);

  async function handleChange({ target }: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = target.files?.[0];
    if (!file) {
      onChange({ kind: "none" });
      return;
    }
    onChange({ kind: "reading" });
    const photo = await shrinkPhoto(file);
    // Mientras tanto se pudo elegir otra: vale la última.
    if (target.files?.[0] !== file) return;
    onChange(photo === null ? { kind: "unreadable" } : { kind: "ready", photo });
  }

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        Foto
      </label>
      <div className="mt-1 flex flex-wrap items-center gap-4">
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Así se va a ver la foto"
            width={960}
            height={720}
            className="aspect-4/3 w-40 rounded-xl bg-quiet object-cover"
          />
        )}
        <input
          id={id}
          name={name}
          type="file"
          accept="image/*"
          aria-invalid={error !== null}
          aria-describedby={noteId}
          onChange={(event) => void handleChange(event)}
          className="min-h-12 max-w-full min-w-0 file:mr-3 file:min-h-12 file:cursor-pointer file:rounded-full file:border-2 file:border-solid file:border-ink file:bg-transparent file:px-5 file:font-bold"
        />
      </div>
      <p
        id={noteId}
        aria-live="polite"
        className={`mt-1 text-sm ${error ? "text-danger" : "text-muted"}`}
      >
        {error ?? (choice.kind === "reading" ? "Cargando…" : "Se recorta al centro, apaisada.")}
      </p>
    </div>
  );
}

function getPreviewUrl(choice: PhotoChoice, currentPhotoId: string | null): string | null {
  if (choice.kind === "ready") return `data:image/jpeg;base64,${choice.photo}`;
  return currentPhotoId === null ? null : getPhotoUrl(currentPhotoId);
}
