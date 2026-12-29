import { useId } from "react";
import { FIELD_STYLE } from "./field-style.js";

interface TextFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password" | "date" | "time" | "number";
  /** Le dice al navegador qué dato es, para que lo complete o guarde la contraseña. */
  autoComplete: string;
  defaultValue?: string;
  /** Para textos de más de un renglón. */
  isMultiline?: boolean;
  hint?: string;
  errors?: string[];
}

/** Campo con su etiqueta, su ayuda y su error, conectados para los lectores de pantalla. */
export function TextField({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  isMultiline = false,
  hint,
  errors,
}: TextFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const error = errors?.[0];
  const note = error ?? hint;
  const sharedProps = {
    id,
    name,
    autoComplete,
    defaultValue,
    "aria-invalid": error !== undefined,
    "aria-describedby": note ? noteId : undefined,
    className: `mt-1 block min-h-12 w-full py-2 ${FIELD_STYLE}`,
  };

  return (
    <div>
      <label htmlFor={id} className="block font-semibold">
        {label}
      </label>
      {isMultiline ? (
        <textarea rows={3} {...sharedProps} />
      ) : (
        <input type={type} spellCheck={type === "email" ? false : undefined} {...sharedProps} />
      )}
      {note && (
        <p id={noteId} className={`mt-1 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
