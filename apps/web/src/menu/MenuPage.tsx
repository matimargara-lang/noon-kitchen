import { addDays, getMondayOf, getShopDate, mondaySchema } from "@noon-kitchen/contracts";
import { Link, useSearchParams } from "react-router";
import { useLoaded } from "../api/use-loaded.js";
import { formatShortDate } from "../ui/format-date.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { fetchWeek } from "./menu-api.js";
import { WeekEditor } from "./WeekEditor.js";

const DAYS_IN_WEEK = 7;
const FRIDAY_OFFSET = 4;
const LINK_STYLE = "min-h-11 content-center font-medium text-brand underline";

/** Pantalla del administrador para armar y publicar el menú (RF-11 y RF-12). */
export function MenuPage() {
  const [searchParams] = useSearchParams();
  const requested = mondaySchema.safeParse(searchParams.get("semana"));
  const monday = requested.success ? requested.data : getNextMonday();

  return (
    <>
      <title>Menú semanal · Noon Kitchen</title>
      <h1 className="text-2xl font-semibold">
        Menú del {formatShortDate(monday)} al {formatShortDate(addDays(monday, FRIDAY_OFFSET))}
      </h1>
      <nav aria-label="Semanas" className="flex gap-6">
        <Link to={`?semana=${addDays(monday, -DAYS_IN_WEEK)}`} className={LINK_STYLE}>
          Semana anterior
        </Link>
        <Link to={`?semana=${addDays(monday, DAYS_IN_WEEK)}`} className={LINK_STYLE}>
          Semana siguiente
        </Link>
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
        <Link to="/admin/platos" className="font-medium text-brand underline">
          Crear platos
        </Link>
      </p>
    );
  }
  return <WeekEditor week={loaded.data} onSaved={reload} />;
}

/** El menú se arma el viernes anterior (RN-01): lo más probable es que se busque la semana que viene. */
function getNextMonday(): string {
  return addDays(getMondayOf(getShopDate(new Date())), DAYS_IN_WEEK);
}
