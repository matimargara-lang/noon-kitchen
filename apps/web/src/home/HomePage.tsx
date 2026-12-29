import { getMondayOf, getServiceDays, getShopDate } from "@noon-kitchen/contracts";
import { useSearchParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { SectionTitle } from "../ui/SectionTitle.js";
import { Hero } from "./Hero.js";
import { HowItWorks } from "./HowItWorks.js";
import { fetchPublicMenu } from "./public-menu-api.js";
import { PublicMenu } from "./PublicMenu.js";
import { useKeepRequestedSection } from "./use-keep-requested-section.js";

/** Portada, menú y cómo se usa. */
export function HomePage() {
  const { loaded, reload } = useLoaded(fetchPublicMenu);
  const [searchParams] = useSearchParams();
  useKeepRequestedSection(loaded.status === "ready");

  return (
    <>
      <title>Noon Kitchen</title>
      <Hero trayMenu={getTrayMenu(searchParams.get("dia"))} />
      {/* Alto mínimo: mientras carga, lo de abajo no salta. */}
      <section
        id="menu"
        className="mx-auto min-h-[34rem] w-[min(72.5rem,91%)] pt-11 min-[50rem]:pt-18"
      >
        {loaded.status === "ready" ? (
          <div className="motion-safe:animate-appear">
            <PublicMenu days={loaded.data} />
          </div>
        ) : (
          <>
            <SectionTitle size="large">El menú de la semana</SectionTitle>
            <div className="mt-4">
              {loaded.status === "loading" ? (
                <p role="status" className="animate-appear-late">
                  Cargando menú…
                </p>
              ) : (
                <LoadProblem message="No pudimos traer el menú." onRetry={() => void reload()} />
              )}
            </div>
          </>
        )}
      </section>
      <HowItWorks />
    </>
  );
}

/** Hay una bandeja de ejemplo por día. Sin día elegido va la de hoy, y el fin de semana, la del lunes. */
function getTrayMenu(requestedDate: string | null): number {
  // La dirección se puede escribir a mano.
  const isDate = requestedDate !== null && !Number.isNaN(Date.parse(requestedDate));
  const date = isDate ? requestedDate : getShopDate(new Date());
  return Math.max(0, getServiceDays(getMondayOf(date)).indexOf(date));
}
