/** Resultado del último cambio. Los lectores de pantalla lo anuncian solos. */
export function ChangeMessages({
  notice,
  problem,
}: {
  notice: string | null;
  problem: string | null;
}) {
  return (
    <>
      <p role="status" className="mt-4 font-semibold text-success empty:hidden">
        {notice}
      </p>
      <p role="alert" className="mt-4 font-semibold text-danger empty:hidden">
        {problem}
      </p>
    </>
  );
}
