import { Link } from "react-router";

export function NotFoundPage() {
  return (
    <>
      <title>Página no encontrada · Noon Kitchen</title>
      <h1 className="text-2xl font-semibold">No encontramos esa página</h1>
      <p className="mt-2">
        <Link to="/" className="font-medium text-brand underline">
          Volver al inicio
        </Link>
      </p>
    </>
  );
}
