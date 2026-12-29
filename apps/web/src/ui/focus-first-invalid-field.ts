/** Mensajes de cada campo, como los devuelve `z.flattenError`. */
export type FieldErrors = Record<string, string[] | undefined>;

/** Lleva el foco al primer campo con error, para no tener que buscarlo. */
export function focusFirstInvalidField(form: HTMLFormElement, errors: FieldErrors): void {
  for (const element of form.elements) {
    const isField = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
    if (isField && errors[element.name]) {
      element.focus();
      return;
    }
  }
}
