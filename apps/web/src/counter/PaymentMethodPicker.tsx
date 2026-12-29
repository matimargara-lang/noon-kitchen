import { PAYMENT_METHODS, type PaymentMethod } from "@noon-kitchen/contracts";
import { useId } from "react";
import { ChoiceField } from "../ui/ChoiceField.js";

const METHOD_NAMES: Record<PaymentMethod, string> = {
  cash: "Efectivo",
  transfer: "Transferencia",
  card: "Tarjeta",
};

interface PaymentMethodPickerProps {
  /** Empieza sin elegir: con uno marcado de antemano, las ventas quedarían mal anotadas. */
  selected: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
}

/** Con qué paga la persona. Solo se anota: el cobro se hace aparte (RN-07). */
export function PaymentMethodPicker({ selected, onSelect }: PaymentMethodPickerProps) {
  const name = useId();

  return (
    <fieldset>
      <legend className="font-semibold">¿Con qué paga?</legend>
      <div className="mt-1">
        {PAYMENT_METHODS.map((method) => (
          <ChoiceField
            key={method}
            type="radio"
            name={name}
            checked={method === selected}
            onChange={() => onSelect(method)}
          >
            {METHOD_NAMES[method]}
          </ChoiceField>
        ))}
      </div>
    </fieldset>
  );
}
