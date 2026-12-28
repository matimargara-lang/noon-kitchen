import { addDays, getMondayOf, getShopDate, mondaySchema } from "@noon-kitchen/contracts";
import { useSearchParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { formatShortDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { PageTitle } from "../ui/PageTitle.js";
import { TextLink } from "../ui/TextLink.js";
import { fetchWeek } from "./menu-api.js";
import { WeekEditor } from "./WeekEditor.js";

const DAYS_IN_WEEK = 7;
const FRIDAY_OFFSET = 4;

/** Pantalla del administrador para armar y publicar el menú (RF-11 y RF-12). */
export function MenuPage() {
  const [searchParams] = useSearchParams();
  const requested = mondaySchema.safeParse(searchParams.get("semana"));
  const monday = requested.success ? requested.data : getNextMonday();

  return (
    <>
      <title>Menú semanal · Noon Kitchen</title>
      <PageTitle>
        Menú del {formatShortDate(monday)} al {formatShortDate(addDays(monday, FRIDAY_OFFSET))}
      </PageTitle>
      <nav aria-label="Semanas" className="mt-3 flex gap-6">
        <TextLink to={`?semana=${addDays(monday, -DAYS_IN_WEEK)}`}>Semana anterior</TextLink>
        <TextLink to={`?semana=${addDays(monday, DAYS_IN_WEEK)}`}>Semana siguiente</TextLink>
      </nav>
      <Week key={monday} monday={monday} />
    </>
  );
}

function Week({ monday }: { monday: string }) {
  const { loaded, reload } = useLoaded((signal) => fetchWeek(monday, signal));

  if (loaded.status === "loading") return <p role="status">Cargando menú…</p>;
  if (loaded.status === "error") {
    return <LoadProblem message="No pudimos traer el menú." onRetry={() => void reload()} />;
  }
  if (loaded.data.dishes.length === 0) {
    return (
      <p>
        Para armar el menú primero hacen falta platos.{" "}
        <TextLink to="/admin/platos">Crear platos</TextLink>
      </p>
    );
  }
  return <WeekEditor week={loaded.data} onSaved={reload} />;
}

/** El menú se arma el viernes anterior (RN-01): lo más probable es que se busque la semana que viene. */
function getNextMonday(): string {
  return addDays(getMondayOf(getShopDate(new Date())), DAYS_IN_WEEK);
}
