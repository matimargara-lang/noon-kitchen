import { formatLongDate, type PickupDay } from "@noon-kitchen/contracts";
import { useId } from "react";

interface SlotPickerProps {
  date: string;
  pickupDay: PickupDay;
  name: string;
  /** El turno que ya tiene un pedido hecho: aparece elegido y con el foco, aunque esté completo. */
  currentTime?: string;
  hasError: boolean;
  onChange: () => void;
}

/** Turnos de un día, para elegir uno (RF-21). Los completos se ven, pero no se pueden elegir. */
export function SlotPicker(props: SlotPickerProps) {
  const { date, pickupDay, name, currentTime, hasError, onChange } = props;
  const noteId = useId();
  const { slots, closesAt } = pickupDay;

  return (
    <fieldset aria-describedby={noteId}>
      <legend className="font-semibold">
        ¿A qué hora lo retirás?
        <span className="sr-only"> {formatLongDate(date)}</span>
      </legend>
      <div className="mt-2 grid grid-cols-[repeat(auto-fill,minmax(5.25rem,1fr))] gap-2">
        {slots.map(({ time, placesLeft }) => {
          const isFull = placesLeft === 0 && time !== currentTime;
          return (
            <label
              key={time}
              className="relative grid min-h-12 cursor-pointer place-items-center content-center rounded-xl border border-line bg-white font-bold tabular-nums hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus has-disabled:cursor-not-allowed has-disabled:border-dashed has-disabled:bg-transparent has-disabled:text-muted"
            >
              <input
                type="radio"
                name={name}
                value={time}
                defaultChecked={time === currentTime}
                autoFocus={time === currentTime}
                disabled={isFull}
                onChange={onChange}
                className="sr-only"
              />
              {time}
              {isFull && <span className="text-xs font-semibold">Completo</span>}
            </label>
          );
        })}
      </div>
      <p id={noteId} className={`mt-2 text-sm ${hasError ? "text-danger" : "text-muted"}`}>
        {hasError
          ? "Elegí un horario de retiro."
          : `Si se te hace tarde, podés pasar hasta las ${closesAt}.`}
      </p>
    </fieldset>
  );
}
