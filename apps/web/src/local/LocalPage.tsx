import { ClosedDaysSection } from "../calendar/ClosedDaysSection.js";
import { StaffSection } from "../staff/StaffSection.js";
import { PageTitle } from "../ui/PageTitle.js";

/**
 * Lo que el administrador configura del local y casi nunca cambia (RF-04 y RF-14).
 * Las dos partes comparten las filas: así sus tarjetas miden lo mismo.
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
    </>
  );
}
