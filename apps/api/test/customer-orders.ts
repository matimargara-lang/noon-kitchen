import {
  addDays,
  type Checkout,
  type CustomerOrder,
  type PendingPurchase,
  type WeeklyMenu,
} from "@noon-kitchen/contracts";
import { eq } from "drizzle-orm";
import { users } from "../src/modules/identity/accounts/accounts.schema.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { createPhoto, type TestApp } from "./test-app.js";

/** Los dos pedidos de una compra, como los ve el cliente: primero el del lunes. */
type TwoOrders = [monday: CustomerOrder, tuesday: CustomerOrder];

/** Compras de un cliente, para probar qué puede hacer después con sus pedidos. */
export interface CustomerOrders {
  customerId: string;
  /**
   * Compra una vianda de cada plato para el lunes y para el martes, a las 12:00: una de $ 8.000 por día. Publica una
   * semana nueva, salvo que se le pida una donde ya compró.
   */
  buy: (monday?: string) => Promise<TwoOrders>;
  buyAndPay: (monday?: string) => Promise<TwoOrders>;
  pay: (purchaseId: string) => Promise<void>;
  find: (purchaseId: string) => Promise<TwoOrders>;
}

/** `emailTag` es el mismo con el que se arrancó la aplicación. */
export async function prepareCustomerOrders(
  app: TestApp,
  emailTag: string,
): Promise<CustomerOrders> {
  const dishId = await createDish(app);
  const customerId = await findCustomerId(app, emailTag);
  let nextMonday = "2085-01-01";

  async function publishNextWeek(): Promise<string> {
    const monday = nextMonday;
    nextMonday = addDays(monday, 7);
    await publishWeek(app, monday, dishId);
    return monday;
  }

  async function buy(monday?: string): Promise<TwoOrders> {
    const menu = await findMenu(app, monday ?? (await publishNextWeek()));
    const response = await app.request("purchases", {
      method: "POST",
      body: {
        orders: [...Map.groupBy(menu.items, (item) => item.date)].map(([date, items]) => ({
          date,
          pickupTime: "12:00",
          meals: items.map(({ id }) => ({ dailyDishId: id, quantity: 1 })),
        })),
      },
      cookie: app.customerCookie,
    });
    return find(((await response.json()) as PendingPurchase).id);
  }

  async function buyAndPay(monday?: string): Promise<TwoOrders> {
    const [{ purchaseId }] = await buy(monday);
    await pay(app, purchaseId);
    return find(purchaseId);
  }

  async function find(purchaseId: string): Promise<TwoOrders> {
    const response = await app.request("orders", { cookie: app.customerCookie });
    const orders = (await response.json()) as CustomerOrder[];
    const [monday, tuesday] = orders.filter((order) => order.purchaseId === purchaseId);
    if (!monday || !tuesday) throw new Error("Faltan los pedidos de la compra.");
    return [monday, tuesday];
  }

  return { customerId, buy, buyAndPay, pay: (purchaseId) => pay(app, purchaseId), find };
}

async function createDish(app: TestApp): Promise<string> {
  const response = await app.request("dishes", {
    method: "POST",
    body: {
      name: "Tarta de prueba",
      description: "Casera.",
      allergens: { kind: "none" },
      dietTagIds: [],
      photo: createPhoto(0),
    },
    cookie: app.adminCookie,
  });
  return ((await response.json()) as { id: string }).id;
}

async function findCustomerId(app: TestApp, emailTag: string): Promise<string> {
  const [customer] = await app
    .get<Database>(DATABASE)
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, `ana.${emailTag}@ejemplo.com`));
  if (!customer) throw new Error("Falta el cliente de prueba.");
  return customer.id;
}

async function publishWeek(app: TestApp, monday: string, dishId: string): Promise<void> {
  const cookie = app.adminCookie;
  const dates = [monday, addDays(monday, 1)];
  await app.request(`menus/${monday}`, {
    method: "PUT",
    body: { items: dates.map((date) => ({ date, dishId, price: "8000", stock: 10 })) },
    cookie,
  });
  await app.request(`menus/${monday}/publish`, { method: "POST", cookie });
}

async function findMenu(app: TestApp, monday: string): Promise<WeeklyMenu> {
  const response = await app.request(`menus/${monday}`, { cookie: app.adminCookie });
  return (await response.json()) as WeeklyMenu;
}

async function pay(app: TestApp, purchaseId: string): Promise<void> {
  const cookie = app.customerCookie;
  const payment = await app.request(`purchases/${purchaseId}/payment`, { method: "POST", cookie });
  const { url } = (await payment.json()) as Checkout;
  const chargeId = url.slice(url.lastIndexOf("/") + 1);
  await app.request(`simulated-charges/${chargeId}/decision`, {
    method: "PUT",
    body: { status: "approved" },
    cookie,
  });
}
