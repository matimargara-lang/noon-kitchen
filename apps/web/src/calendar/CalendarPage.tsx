import { getShopDate, type ClosedDay } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatFullDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { useChange } from "../ui/use-change.js";
import { closeDay, fetchClosedDays, reopenDay } from "./closed-days-api.js";
import { CloseDayForm } from "./CloseDayForm.js";

/** Pantalla del administrador para los feriados y otros días sin atención (RF-14). */
export function CalendarPage() {
  const { loaded, reload } = useLoaded(fetchClosedDays);
  const { notice, problem, isBusy, apply } = useChange();
  const today = getShopDate(new Date());

  if (loaded.status === "loading") return <p role="status">Cargando calendario…</p>;
  if (loaded.status === "error") {
    return <LoadProblem message="No pudimos traer el calendario." onRetry={() => void reload()} />;
  }
  const upcomingDays = loaded.data.filter((day) => day.date >= today);

  function handleClose(day: ClosedDay): Promise<boolean> {
    return apply(
      async () => {
        await closeDay(day);
        await reload();
      },
      `El local queda cerrado el ${formatFullDate(day.date)}.`,
    );
  }

  function handleReopen({ date }: ClosedDay): Promise<boolean> {
    return apply(
      async () => {
        await reopenDay(date);
        await reload();
      },
      `El local vuelve a abrir el ${formatFullDate(date)}.`,
    );
  }

  return (
    <>
      <title>Calendario · Noon Kitchen</title>
      <h1 className="text-2xl font-semibold">Días sin atención</h1>
      <p className="mt-2">
        Cargá los feriados y los días en que decidas no abrir. Los sábados y domingos ya están
        cerrados.
      </p>
      <CloseDayForm today={today} isBusy={isBusy} onClose={handleClose} />
      <ChangeMessages notice={notice} problem={problem} />
      <section className="mt-8">
        <h2 className="text-lg font-semibold">Próximos</h2>
        {upcomingDays.length > 0 ? (
          <ul className="mt-2 divide-y divide-line/40">
            {upcomingDays.map((day) => (
              <li
                key={day.date}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3"
              >
                <div className="min-w-0 break-words">
                  <p className="font-medium first-letter:uppercase">{formatFullDate(day.date)}</p>
                  <p>{day.reason}</p>
                </div>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleReopen(day)}
                  aria-label={`Volver a abrir el ${formatFullDate(day.date)}`}
                  className="min-h-11 font-medium text-brand underline disabled:opacity-60"
                >
                  Volver a abrir
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2">No hay días cerrados por delante.</p>
        )}
      </section>
    </>
  );
}
