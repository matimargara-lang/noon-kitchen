import { getShopDate, type ClosedDay } from "@noon-kitchen/contracts";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatFullDate } from "../ui/format-date.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { closeDay, fetchClosedDays, reopenDay } from "./closed-days-api.js";
import { ClosedDayList } from "./ClosedDayList.js";
import { CloseDayForm } from "./CloseDayForm.js";

/** Feriados y otros días sin atención (RF-14). */
export function ClosedDaysSection() {
  const { loaded, reload } = useLoaded(fetchClosedDays);
  const { notice, problem, isBusy, apply } = useChange();
  const today = getShopDate(new Date());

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
    <section className="lg:row-span-4 lg:grid lg:grid-rows-subgrid">
      <SectionTitle>Días sin atención</SectionTitle>
      <p className="mt-4">
        Cargá los feriados y los días en que decidas no abrir. Los sábados y domingos ya están
        cerrados.
      </p>
      <div className="mt-6 grid">
        <CloseDayForm today={today} isBusy={isBusy} onClose={handleClose} />
      </div>
      <div>
        <ChangeMessages notice={notice} problem={problem} />
        <div className="mt-6">
          <LoadedContent
            loaded={loaded}
            loadingText="Cargando días…"
            problemText="No pudimos traer los días cerrados."
            onRetry={reload}
          >
            {(days) => (
              <ClosedDayList
                days={days.filter((day) => day.date >= today)}
                isBusy={isBusy}
                onReopen={(day) => void handleReopen(day)}
              />
            )}
          </LoadedContent>
        </div>
      </div>
    </section>
  );
}
