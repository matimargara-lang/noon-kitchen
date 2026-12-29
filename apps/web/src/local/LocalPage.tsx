import { ClosedDaysSection } from "../calendar/ClosedDaysSection.js";
import { PickupSection } from "../pickup/PickupSection.js";
import { StaffSection } from "../staff/StaffSection.js";
import { StockSection } from "../stock/StockSection.js";
import { PageTitle } from "../ui/PageTitle.js";

/**
 * Lo que el administrador configura del local y casi nunca cambia (RF-04, RF-13, RF-14 y RF-15).
 * Los días y el equipo comparten las filas: así sus tarjetas miden lo mismo.
 */
export function LocalPage() {
  return (
    <>
      <title>Local · Noon Kitchen</title>
      <PageTitle>Local</PageTitle>
      <div className="mt-8 grid gap-x-14 gap-y-14 lg:grid-cols-2 lg:grid-rows-[auto_auto_auto_1fr] lg:gap-y-0">
        <ClosedDaysSection />
        <StaffSection />
      </div>
      <div className="mt-14">
        <PickupSection />
      </div>
      <div className="mt-14">
        <StockSection />
      </div>
    </>
  );
}
