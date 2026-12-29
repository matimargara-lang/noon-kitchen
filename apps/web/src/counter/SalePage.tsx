import {
  counterSaleInputSchema,
  getTotal,
  type CounterDish,
  type CounterMenu,
  type PaymentMethod,
} from "@noon-kitchen/contracts";
import { useState } from "react";
import { useLoaded } from "../api/use-loaded.js";
import { useReloadOnReturn } from "../api/use-reload-on-return.js";
import { Button } from "../ui/Button.js";
import { ChangeMessages } from "../ui/ChangeMessages.js";
import { formatPrice } from "../ui/format-price.js";
import { LoadedContent } from "../ui/LoadedContent.js";
import { PageTitle } from "../ui/PageTitle.js";
import { Panel } from "../ui/Panel.js";
import { useChange } from "../ui/use-change.js";
import { fetchCounterMenu, registerSale } from "./counter-api.js";
import { PaymentMethodPicker } from "./PaymentMethodPicker.js";
import { SaleDishes } from "./SaleDishes.js";

/** Venta sin reserva, para quien llega al local (RF-43 y RF-44). */
export function SalePage() {
  const { loaded, reload } = useLoaded(fetchCounterMenu);
  useReloadOnReturn(reload);

  return (
    <>
      <title>Venta · Noon Kitchen</title>
      <PageTitle>Vender en el mostrador</PageTitle>
      <div className="mt-8">
        <LoadedContent
          loaded={loaded}
          loadingText="Cargando los platos de hoy…"
          problemText="No pudimos traer los platos de hoy."
          onRetry={reload}
        >
          {(menu) => <SaleForm menu={menu} onChanged={reload} />}
        </LoadedContent>
      </div>
    </>
  );
}

/** Lo que se lleva una persona. `meals` tiene la cantidad de cada plato, por su id. */
interface Sale {
  /** Repetir el envío con el mismo id no vende dos veces. Por eso cambia recién con otra venta. */
  id: string;
  meals: ReadonlyMap<string, number>;
  paymentMethod: PaymentMethod | null;
}

function createSale(): Sale {
  return { id: crypto.randomUUID(), meals: new Map(), paymentMethod: null };
}

interface SaleFormProps {
  menu: CounterMenu;
  /** Cambió el stock: hay que volver a traer los platos. */
  onChanged: () => Promise<void>;
}

function SaleForm({ menu, onChanged }: SaleFormProps) {
  const [sale, setSale] = useState(createSale);
  const [mistake, setMistake] = useState<string | null>(null);
  const { notice, problem, isBusy, apply } = useChange();
  const total = getSaleTotal(menu.dishes, sale.meals);

  if (menu.dishes.length === 0) {
    return <p>Hoy no hay platos para vender: el local no abre o falta publicar el menú.</p>;
  }

  function handleQuantityChange(dailyDishId: string, quantity: number): void {
    const meals = new Map(sale.meals);
    if (quantity === 0) meals.delete(dailyDishId);
    else meals.set(dailyDishId, quantity);
    setSale({ ...sale, meals });
  }

  async function handleRegister(): Promise<void> {
    const parsed = counterSaleInputSchema.safeParse({
      id: sale.id,
      paymentMethod: sale.paymentMethod,
      meals: [...sale.meals].map(([dailyDishId, quantity]) => ({ dailyDishId, quantity })),
    });
    setMistake(parsed.error?.issues[0]?.message ?? null);
    if (!parsed.success) return;

    const isRegistered = await apply(
      () => registerSale(parsed.data),
      `Venta registrada: ${formatPrice(total)}.`,
    );
    if (isRegistered) setSale(createSale());
    // También si falló: puede que otra venta o un pedido web se hayan llevado el stock.
    await onChanged();
  }

  return (
    <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1fr_22rem]">
      <SaleDishes dishes={menu.dishes} meals={sale.meals} onChange={handleQuantityChange} />
      <Panel>
        <PaymentMethodPicker
          selected={sale.paymentMethod}
          onSelect={(paymentMethod) => setSale({ ...sale, paymentMethod })}
        />
        <p className="mt-6 flex flex-wrap items-baseline justify-between gap-x-4 border-t border-ink/20 pt-4">
          <span className="font-semibold">Total</span>
          <span className="font-title text-4xl font-extrabold lining-nums">
            {formatPrice(total)}
          </span>
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2">
          <Button
            aria-disabled={isBusy}
            onClick={() => {
              if (!isBusy) void handleRegister();
            }}
          >
            {isBusy ? "Registrando…" : "Registrar venta"}
          </Button>
          <Button
            variant="text"
            onClick={() => {
              setSale(createSale());
              setMistake(null);
            }}
          >
            Vaciar
          </Button>
        </div>
        <ChangeMessages notice={mistake === null ? notice : null} problem={mistake ?? problem} />
      </Panel>
    </div>
  );
}

function getSaleTotal(dishes: CounterDish[], meals: Sale["meals"]): string {
  return getTotal(
    dishes.map(({ dailyDishId, price }) => ({ price, quantity: meals.get(dailyDishId) ?? 0 })),
  );
}
