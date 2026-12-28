import { PageTitle } from "./PageTitle.js";
import { TextLink } from "./TextLink.js";

export function NotFoundPage() {
  return (
    <>
      <title>Página no encontrada · Noon Kitchen</title>
      <PageTitle>No encontramos esa página</PageTitle>
      <p className="mt-2">
        <TextLink to="/">Volver al inicio</TextLink>
      </p>
    </>
  );
}
