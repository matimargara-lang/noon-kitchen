import type { Dish, DishInput } from "@noon-kitchen/contracts";
import { useState } from "react";
import { UserError } from "../api/send-json.js";
import { useLoaded } from "../api/use-loaded.js";
import { LoadProblem } from "../ui/LoadProblem.js";
import { DishForm } from "./DishForm.js";
import { DishList } from "./DishList.js";
import { createDish, fetchCatalog, setDishActive, updateDish } from "./dishes-api.js";

/** Qué se está cargando: un plato nuevo, uno que existe (por su id) o nada. */
type Editing = { kind: "new" } | { kind: "existing"; id: string };

/** Pantalla del administrador para crear, editar y dar de baja platos (RF-10). */
export function DishesPage() {
  const { loaded, reload } = useLoaded(fetchCatalog);
  const [editing, setEditing] = useState<Editing | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  if (loaded.status === "loading") return <p role="status">Cargando platos…</p>;
  if (loaded.status === "error") {
    return <LoadProblem message="No pudimos traer los platos." onRetry={() => void reload()} />;
  }
  const catalog = loaded.data;

  function startEditing(next: Editing): void {
    setNotice(null);
    setProblem(null);
    setEditing(next);
  }

  async function handleSave(input: DishInput): Promise<void> {
    if (editing?.kind === "existing") await updateDish(editing.id, input);
    else await createDish(input);
    await reload();
    setEditing(null);
    setNotice(`Guardaste «${input.name}».`);
  }

  async function handleToggleActive(dish: Dish): Promise<void> {
    setNotice(null);
    setProblem(null);
    setIsBusy(true);
    try {
      await setDishActive(dish.id, !dish.isActive);
      await reload();
      setNotice(
        dish.isActive ? `Diste de baja «${dish.name}».` : `Volviste a ofrecer «${dish.name}».`,
      );
    } catch (error: unknown) {
      if (!(error instanceof UserError)) throw error;
      setProblem(error.message);
    } finally {
      setIsBusy(false);
    }
  }

  if (editing) {
    const dish =
      editing.kind === "existing" ? catalog.dishes.find(({ id }) => id === editing.id) : undefined;
    return (
      <>
        <title>Platos · Noon Kitchen</title>
        <DishForm
          dish={dish ?? null}
          tags={catalog.tags}
          onSave={handleSave}
          onCancel={() => setEditing(null)}
        />
      </>
    );
  }

  const activeDishes = catalog.dishes.filter((dish) => dish.isActive);
  const retiredDishes = catalog.dishes.filter((dish) => !dish.isActive);
  const listProps = {
    isBusy,
    onEdit: (dish: Dish) => startEditing({ kind: "existing", id: dish.id }),
    onToggleActive: (dish: Dish) => void handleToggleActive(dish),
  };

  return (
    <>
      <title>Platos · Noon Kitchen</title>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Platos</h1>
        <button
          type="button"
          onClick={() => startEditing({ kind: "new" })}
          className="min-h-12 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark"
        >
          Nuevo plato
        </button>
      </div>
      <p role="status" className="mt-4 font-medium text-brand empty:hidden">
        {notice}
      </p>
      <p role="alert" className="mt-4 font-medium text-danger empty:hidden">
        {problem}
      </p>
      <section className="mt-4">
        <h2 className="text-lg font-semibold">En oferta</h2>
        {activeDishes.length > 0 ? (
          <DishList dishes={activeDishes} {...listProps} />
        ) : (
          <p className="mt-2">Todavía no hay platos. Creá el primero con «Nuevo plato».</p>
        )}
      </section>
      {retiredDishes.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-semibold">Dados de baja</h2>
          <DishList dishes={retiredDishes} {...listProps} />
        </section>
      )}
    </>
  );
}
