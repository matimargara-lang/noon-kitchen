import { PHOTO_CREDITS } from "./photo-credits.js";

const LINK_STYLE = "underline underline-offset-4 hover:decoration-2";

/** Autores y licencias de las fotos de los platos de ejemplo. */
export function PhotoCredits() {
  return (
    <details className="mt-8">
      <summary className="min-h-11 cursor-pointer content-center font-semibold">
        Autores de las fotos
      </summary>
      <p className="max-w-prose">Vienen de Wikimedia Commons. Les cambiamos el tamaño.</p>
      <ul className="mt-4 space-y-3">
        {PHOTO_CREDITS.map(({ dish, author, sourceUrl, license, licenseUrl }) => (
          <li key={dish}>
            <a href={sourceUrl} className={LINK_STYLE}>
              {dish}
            </a>
            , de {author},{" "}
            <a href={licenseUrl} className={LINK_STYLE}>
              {license}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
