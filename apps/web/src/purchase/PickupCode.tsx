const CODE_GROUP_LENGTH = 3;

/** Un código de retiro, partido en dos para leerlo mejor. */
export function PickupCode({ code }: { code: string }) {
  return (
    // Sin traducir: el traductor del navegador podría cambiarle una letra.
    <span translate="no" className="whitespace-nowrap">
      {/* Letra por letra: si no, un lector de pantalla intenta pronunciarlo. */}
      <span className="sr-only">{[...code].join(" ")}</span>
      <span aria-hidden="true">
        {code.slice(0, CODE_GROUP_LENGTH)} {code.slice(CODE_GROUP_LENGTH)}
      </span>
    </span>
  );
}
