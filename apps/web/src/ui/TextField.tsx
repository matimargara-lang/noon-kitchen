import { useId } from "react";

interface TextFieldProps {
  label: string;
  name: string;
  type?: "text" | "email" | "password";
  /** Le dice al navegador qué dato es, para que lo complete o guarde la contraseña. */
  autoComplete: string;
  hint?: string;
  errors?: string[];
}

/** Campo con su etiqueta, su ayuda y su error, conectados para los lectores de pantalla. */
export function TextField({
  label,
  name,
  type = "text",
  autoComplete,
  hint,
  errors,
}: TextFieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  const error = errors?.[0];
  const note = error ?? hint;

  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error !== undefined}
        aria-describedby={note ? noteId : undefined}
        className="mt-1 block min-h-12 w-full rounded-lg border border-line bg-white px-3 aria-invalid:border-2 aria-invalid:border-danger"
      />
      {note && (
        <p id={noteId} className={`mt-1 text-sm ${error ? "text-danger" : "text-muted"}`}>
          {note}
        </p>
      )}
    </div>
  );
}
