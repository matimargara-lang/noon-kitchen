import { useLoaded } from "../api/use-loaded.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { PageTitle } from "../ui/PageTitle.js";
import { fetchPublicMenu } from "./public-menu-api.js";
import { PublicMenu } from "./PublicMenu.js";

export function HomePage() {
  const { loaded, reload } = useLoaded(fetchPublicMenu);

  return (
    <>
      <title>Noon Kitchen</title>
      <PageTitle>Viandas para retirar al mediodía</PageTitle>
      {loaded.status === "loading" && <p role="status">Cargando menú…</p>}
      {loaded.status === "error" && (
        <LoadProblem message="No pudimos traer el menú." onRetry={() => void reload()} />
      )}
      {loaded.status === "ready" && <PublicMenu days={loaded.data} />}
    </>
  );
}
