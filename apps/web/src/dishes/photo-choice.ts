/** Qué se eligió en el campo de la foto. Leer y achicar el archivo tarda, y puede no salir bien. */
export type PhotoChoice =
  | { kind: "none" }
  | { kind: "reading" }
  | { kind: "unreadable" }
  | { kind: "ready"; photo: string };

/** Por qué todavía no se puede guardar el plato con esa foto, o `null` si se puede. */
export function describePhotoProblem(choice: PhotoChoice, hasCurrentPhoto: boolean): string | null {
  switch (choice.kind) {
    case "none":
      return hasCurrentPhoto ? null : "Subí una foto del plato.";
    case "reading":
      return "Esperá a que termine de cargar la foto.";
    case "unreadable":
      return "No pudimos leer ese archivo. Probá con una foto JPEG o PNG.";
    case "ready":
      return null;
  }
}
