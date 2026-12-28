import type { Dish } from "@noon-kitchen/contracts";
import { useId } from "react";
import { fieldNameOf, keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

interface DraftItemRowProps {
  item: DraftItem;
  dish: Dish | undefined;
  errors: DraftItemErrors;
  onChange: (item: DraftItem) => void;
  onRemove: () => void;
}

/** Un plato de un día, con su precio y su stock. */
export function DraftItemRow({ item, dish, errors, onChange, onRemove }: DraftItemRowProps) {
  const name = dish?.name ?? "Plato desconocido";

  return (
    <li className="flex flex-wrap items-start gap-x-4 gap-y-2 py-3">
      <div className="min-w-0 flex-1 basis-56 break-words sm:pt-8">
        <p className="font-medium">{name}</p>
        {dish && !dish.isActive && (
          <p className="text-sm text-danger">Dado de baja: los clientes no lo ven</p>
        )}
      </div>
      <SmallField
        name={fieldNameOf(keyOf(item), "price")}
        label="Precio ($)"
        accessibleLabel={`Precio de ${name}`}
        inputMode="decimal"
        value={item.price}
        error={errors.price}
        onChange={(price) => onChange({ ...item, price })}
      />
      <SmallField
        name={fieldNameOf(keyOf(item), "stock")}
        label="Stock"
        accessibleLabel={`Stock de ${name}`}
        inputMode="numeric"
        value={item.stock}
        error={errors.stock}
        onChange={(stock) => onChange({ ...item, stock })}
      />
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Sacar ${name}`}
        className="min-h-11 font-medium text-brand underline mt-6"
      >
        Sacar
      </button>
    </li>
  );
}

interface SmallFieldProps {
  name: string;
  label: string;
  /** Nombre completo para lectores de pantalla: «Precio» solo no dice de qué plato. */
  accessibleLabel: string;
  inputMode: "decimal" | "numeric";
  value: string;
  error: string | undefined;
  onChange: (value: string) => void;
}

function SmallField(props: SmallFieldProps) {
  const errorId = useId();

  return (
    <div className="w-28">
      <span aria-hidden="true" className="text-sm text-muted">
        {props.label}
      </span>
      <input
        type="text"
        name={props.name}
        inputMode={props.inputMode}
        autoComplete="off"
        aria-label={props.accessibleLabel}
        aria-invalid={props.error !== undefined}
        aria-describedby={props.error ? errorId : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className="block min-h-11 w-full scroll-mb-40 rounded-lg border border-line bg-white px-3 aria-invalid:border-2 aria-invalid:border-danger"
      />
      {props.error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}
