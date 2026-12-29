import { useRef } from "react";
import { Button } from "./Button.js";

interface QuantityStepperProps {
  itemName: string;
  quantity: number;
  canAdd: boolean;
  /** Dónde se suma, para los lectores de pantalla: «en tu pedido». */
  place: string;
  onChange: (quantity: number) => void;
}

/** Suma y resta de a uno. En cero, solo ofrece agregar. */
export function QuantityStepper(props: QuantityStepperProps) {
  const { itemName, quantity, canAdd, place, onChange } = props;
  const addRef = useRef<HTMLButtonElement>(null);

  return (
    <div className="flex items-center justify-end gap-1">
      {quantity > 0 && (
        <Button
          variant="icon"
          aria-label={`Sacar una vianda de ${itemName}`}
          onClick={() => {
            // Al llegar a cero el botón que se tocó desaparece: el foco pasa al que queda.
            if (quantity === 1) addRef.current?.focus();
            onChange(quantity - 1);
          }}
        >
          <SignIcon path="M5 12h14" />
        </Button>
      )}
      <span
        role="status"
        className="min-w-6 text-center text-lg font-bold tabular-nums empty:hidden"
      >
        {quantity > 0 && (
          <>
            {quantity}
            <span className="sr-only">
              {" "}
              de {itemName} {place}
            </span>
          </>
        )}
      </span>
      {/* Es el mismo botón aunque cambie de aspecto: quien usa teclado no pierde el foco. */}
      <Button
        ref={addRef}
        variant={quantity > 0 ? "icon" : "primary"}
        aria-label={quantity > 0 ? `Sumar una vianda de ${itemName}` : `Agregar ${itemName}`}
        aria-disabled={!canAdd}
        onClick={() => {
          if (canAdd) onChange(quantity + 1);
        }}
      >
        {quantity > 0 ? <SignIcon path="M5 12h14M12 5v14" /> : "Agregar"}
      </Button>
    </div>
  );
}

function SignIcon({ path }: { path: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5 fill-none stroke-current stroke-[2.5]"
      strokeLinecap="round"
    >
      <path d={path} />
    </svg>
  );
}
