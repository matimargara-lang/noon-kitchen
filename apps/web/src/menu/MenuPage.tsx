import {
  addDays,
  getMondayOf,
  getShopDate,
  mondaySchema,
  type Dish,
} from "@noon-kitchen/contracts";
import { useSearchParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { DishCatalog } from "../dishes/DishCatalog.js";
import { fetchCatalog } from "../dishes/dishes-api.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { WeekNav } from "../ui/WeekNav.js";
import { fetchWeek } from "./menu-api.js";
import { WeekEditor } from "./WeekEditor.js";

const DAYS_IN_WEEK = 7;

/** Pantalla del administrador para armar la semana y mantener los platos (RF-10, RF-11 y RF-12). */
export function MenuPage() {
  const { loaded, reload } = useLoaded(fetchCatalog);

  return (
    <>
      <title>Menú · Noon Kitchen</title>
      <LoadedContent
        loaded={loaded}
        loadingText="Cargando menú…"
        problemText="No pudimos traer los platos."
        onRetry={reload}
      >
        {(catalog) => (
          <div className="space-y-14">
            <WeekPlanner dishes={catalog.dishes} />
            <DishCatalog catalog={catalog} onChanged={reload} />
          </div>
        )}
      </LoadedContent>
    </>
  );
}

function WeekPlanner({ dishes }: { dishes: Dish[] }) {
  const [searchParams] = useSearchParams();
  const requested = mondaySchema.safeParse(searchParams.get("semana"));
  const monday = requested.success ? requested.data : getNextMonday();

  return (
    <section>
      <div className="grid items-center gap-x-8 gap-y-3 sm:flex sm:justify-between">
        <PageTitle>Menú semanal</PageTitle>
        <WeekNav
          monday={monday}
          previousTo={`?semana=${addDays(monday, -DAYS_IN_WEEK)}`}
          nextTo={`?semana=${addDays(monday, DAYS_IN_WEEK)}`}
        />
      </div>
      {dishes.length > 0 ? (
        <Week key={monday} monday={monday} dishes={dishes} />
      ) : (
        <p className="mt-4">Para armar el menú primero hacen falta platos. Creá uno en «Platos».</p>
      )}
    </section>
  );
}

function Week({ monday, dishes }: { monday: string; dishes: Dish[] }) {
  const { loaded, reload } = useLoaded((signal) => fetchWeek(monday, signal));

  return (
    <LoadedContent
      loaded={loaded}
      loadingText="Cargando semana…"
      problemText="No pudimos traer la semana."
      onRetry={reload}
    >
      {(week) => <WeekEditor week={week} dishes={dishes} onSaved={reload} />}
    </LoadedContent>
  );
}

/** El menú se arma el viernes anterior (RN-01): lo más probable es que se busque la semana que viene. */
function getNextMonday(): string {
  return addDays(getMondayOf(getShopDate(new Date())), DAYS_IN_WEEK);
}
