import { getShopDate, type ClosedDay } from "@noon-kitchen/contracts";
import { useState } from "react";
import { UserError } from "../api/send-json.js";
import { useLoaded } from "../api/use-loaded.js";
import { formatFullDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { closeDay, fetchClosedDays, reopenDay } from "./closed-days-api.js";
import { CloseDayForm } from "./CloseDayForm.js";

/** Pantalla del administrador para los feriados y otros días sin atención (RF-14). */
export function CalendarPage() {
  const { loaded, reload } = useLoaded(fetchClosedDays);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const today = getShopDate(new Date());

  if (loaded.status === "loading") return <p role="status">Cargando calendario…</p>;
  if (loaded.status === "error") {
    return <LoadProblem message="No pudimos traer el calendario." onRetry={() => void reload()} />;
  }
  const upcomingDays = loaded.data.filter((day) => day.date >= today);

  /** Hace un cambio, actualiza la lista y avisa. Devuelve si salió bien. */
  async function apply(change: () => Promise<void>, doneNotice: string): Promise<boolean> {
    setNotice(null);
    setProblem(null);
    setIsBusy(true);
    try {
      await change();
      await reload();
      setNotice(doneNotice);
      return true;
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
      return false;
    } finally {
      setIsBusy(false);
    }
  }

  function handleClose(day: ClosedDay): Promise<boolean> {
    return apply(() => closeDay(day), `El local queda cerrado el ${formatFullDate(day.date)}.`);
  }

  function handleReopen({ date }: ClosedDay): Promise<boolean> {
    return apply(() => reopenDay(date), `El local vuelve a abrir el ${formatFullDate(date)}.`);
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
      <p role="status" className="mt-4 font-medium text-brand empty:hidden">
        {notice}
      </p>
      <p role="alert" className="mt-4 font-medium text-danger empty:hidden">
        {problem}
      </p>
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
