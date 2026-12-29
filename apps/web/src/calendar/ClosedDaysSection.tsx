import { getShopDate, type ClosedDay } from "@noon-kitchen/contracts";
import { useState } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatFullDate } from "../ui/format-date.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { useChange } from "../ui/use-change.js";
import { closeDay, countOrdersOn, fetchClosedDays, reopenDay } from "./closed-days-api.js";
import { ClosedDayList } from "./ClosedDayList.js";
import { CloseDayDialog } from "./CloseDayDialog.js";
import { CloseDayForm } from "./CloseDayForm.js";

/** Un día que se quiere cerrar y ya tiene pedidos pagados. */
interface BookedDay {
  day: ClosedDay;
  orderCount: number;
}

/** Feriados y otros días sin atención (RF-14 y RF-37). */
export function ClosedDaysSection() {
  const { loaded, reload } = useLoaded(fetchClosedDays);
  const { notice, problem, isBusy, apply } = useChange();
  const [bookedDay, setBookedDay] = useState<BookedDay | null>(null);
  /** Cambia después de cerrar un día: así el formulario empieza vacío. */
  const [closedCount, setClosedCount] = useState(0);
  const today = getShopDate(new Date());

  /** Si ya hay pedidos, pregunta antes: cerrar ese día los cancela. */
  async function handleRequest(day: ClosedDay): Promise<void> {
    let orderCount = 0;
    const isCounted = await apply(async () => {
      orderCount = await countOrdersOn(day.date);
    }, "");
    if (!isCounted) return;
    if (orderCount > 0) setBookedDay({ day, orderCount });
    else await handleClose(day);
  }

  async function handleClose(day: ClosedDay): Promise<void> {
    await apply(
      async () => {
        await closeDay(day);
        setBookedDay(null);
        setClosedCount((count) => count + 1);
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
        <CloseDayForm
          key={closedCount}
          today={today}
          isBusy={isBusy}
          onClose={(day) => void handleRequest(day)}
        />
      </div>
      <div>
        <ChangeMessages notice={notice} problem={bookedDay ? null : problem} />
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
      {bookedDay && (
        <CloseDayDialog
          day={bookedDay.day}
          orderCount={bookedDay.orderCount}
          problem={problem}
          isBusy={isBusy}
          onConfirm={() => void handleClose(bookedDay.day)}
          onCancel={() => setBookedDay(null)}
        />
      )}
    </section>
  );
}
