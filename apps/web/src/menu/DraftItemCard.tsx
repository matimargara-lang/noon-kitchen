import type { Dish } from "@noon-kitchen/contracts";
import { useId } from "react";
import { Button } from "../ui/Button.js";
import { FIELD_STYLE } from "../ui/field-style.js";
import { fieldNameOf, keyOf, type DraftItem, type DraftItemErrors } from "./week-draft.js";

interface DraftItemCardProps {
  item: DraftItem;
  dish: Dish | undefined;
  errors: DraftItemErrors;
  onChange: (item: DraftItem) => void;
  onRemove: () => void;
  /** Avisa que no se va a poder preparar. `null` si todavía no lo pudo reservar nadie. */
  onMarkUnavailable: (() => void) | null;
}

/** Un plato de un día, con su precio y su stock. En una columna angosta los campos van abajo. */
export function DraftItemCard(props: DraftItemCardProps) {
  const { item, dish, errors, onChange, onRemove, onMarkUnavailable } = props;
  const name = dish?.name ?? "Plato desconocido";

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 py-3 @md:grid-cols-[minmax(0,1fr)_15rem_auto]">
      <div className="min-w-0 pt-2.5 break-words @md:pt-8">
        <p className="leading-snug font-bold">{name}</p>
        {dish && !dish.isActive && (
          <p className="text-sm text-danger">Dado de baja: los clientes no lo ven</p>
        )}
      </div>
      <div className="col-span-2 row-start-2 grid grid-cols-2 gap-2 @md:col-span-1 @md:row-start-auto">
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
      </div>
      {onMarkUnavailable && (
        <div className="col-span-full text-sm">
          <Button
            variant="text"
            onClick={onMarkUnavailable}
            aria-label={`Marcar ${name} como no disponible`}
          >
            Marcar no disponible
          </Button>
        </div>
      )}
      <div className="col-start-2 row-start-1 -mr-2 @md:col-start-3 @md:pt-6">
        <Button variant="icon" onClick={onRemove} aria-label={`Sacar ${name}`}>
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-5 stroke-current stroke-[2.2]"
            strokeLinecap="round"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </Button>
      </div>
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
  const id = useId();
  const errorId = `${id}-error`;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className="block text-sm whitespace-nowrap text-muted">
        {props.label}
      </label>
      <input
        id={id}
        type="text"
        name={props.name}
        inputMode={props.inputMode}
        autoComplete="off"
        aria-label={props.accessibleLabel}
        aria-invalid={props.error !== undefined}
        aria-describedby={props.error ? errorId : undefined}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        className={`block min-h-11 w-full tabular-nums ${FIELD_STYLE}`}
      />
      {props.error && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {props.error}
        </p>
      )}
    </div>
  );
}
