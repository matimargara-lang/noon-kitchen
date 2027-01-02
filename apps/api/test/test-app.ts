import "reflect-metadata";
import type { Type } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { AppModule } from "../src/app.module.js";
import { configureApp } from "../src/configure-app.js";
import { createAdmin } from "../src/modules/identity/accounts/create-admin.js";
import { EMAIL_SENDER, type Email, type EmailSender } from "../src/modules/notifications/index.js";
import { IGNORES_PICKUP_HOURS } from "../src/modules/orders/index.js";
import {
  PAYMENT_GATEWAY,
  type PaymentGateway,
} from "../src/modules/payments/gateway/payment-gateway.js";
import { DATABASE, type Database } from "../src/shared/database/index.js";
import { copyDatabase } from "./copy-database.js";

const DEFAULT_WEB_URL = "http://localhost:5173";
const PASSWORD = "contraseña-de-prueba";

interface RequestOptions {
  method?: string;
  body?: object;
  cookie?: string;
  origin?: string;
  /** Dirección de internet de quien hace el pedido. Si no se indica, es siempre una distinta. */
  address?: string;
  authorization?: string;
  /** Otras cabeceras, como las que firma un proveedor. */
  headers?: Record<string, string>;
}

interface TestAppOptions {
  isDemo?: boolean;
  /** Con los datos de la demo, pero respetando el horario de retiro como en el local. */
  keepsPickupHours?: boolean;
  /** Quién cobra. Si no se indica, los pagos simulados. */
  paymentGateway?: PaymentGateway;
  /** Quién envía los emails. Si no se indica, quedan en `sentEmails`. */
  emailSender?: EmailSender;
  /** Dirección de la web. */
  webUrl?: string;
}

/** La aplicación completa, encendida para un archivo de tests. */
export interface TestApp {
  request: (path: string, options?: RequestOptions) => Promise<Response>;
  /** Llama a una tarea programada con su clave, como lo hace Vercel. */
  runTask: (path: string) => Promise<Response>;
  /** Un servicio de la aplicación, para probarlo sin pasar por la red. */
  get: <Service>(token: Type<Service> | symbol) => Service;
  /** Los emails que se habrían enviado. En la demo queda vacío: van a su bandeja. */
  sentEmails: Email[];
  cookieOf: (response: Response) => string;
  adminCookie: string;
  customerCookie: string;
  close: () => Promise<void>;
}

/**
 * Enciende la aplicación con un administrador y un cliente, en una base propia que se llama `name`:
 * los archivos corren a la vez, y lo que configura uno no puede cambiarles el resultado a los demás.
 */
export async function startTestApp(name: string, options: TestAppOptions = {}): Promise<TestApp> {
  const { isDemo = false, keepsPickupHours = false, paymentGateway } = options;
  const { webUrl = DEFAULT_WEB_URL } = options;
  const sentEmails: Email[] = [];
  const { emailSender = createEmailRecorder(sentEmails) } = options;
  process.env.WEB_URL = webUrl;
  process.env.DATABASE_URL = await copyDatabase(name);
  const builder = Test.createTestingModule({
    imports: [AppModule.register({ DEMO_MODE: isDemo })],
  });
  if (!isDemo) builder.overrideProvider(EMAIL_SENDER).useValue(emailSender);
  if (keepsPickupHours) builder.overrideProvider(IGNORES_PICKUP_HOURS).useValue(false);
  if (paymentGateway) builder.overrideProvider(PAYMENT_GATEWAY).useValue(paymentGateway);
  const testingModule = await builder.compile();
  const app = testingModule.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.listen(0);
  const url = `${await app.getUrl()}/api`;

  function request(path: string, options: RequestOptions = {}): Promise<Response> {
    const { method = "GET", body, cookie = "", origin = webUrl, authorization = "" } = options;
    const { address = createAddress() } = options;
    return fetch(`${url}/${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": address,
        origin,
        cookie,
        authorization,
        ...options.headers,
      },
      body: body && JSON.stringify(body),
    });
  }

  const adminEmail = `admin.${name}@ejemplo.com`;
  await createAdmin(app.get<Database>(DATABASE), {
    name: "Martín",
    email: adminEmail,
    password: PASSWORD,
  });
  const signIn = await request("auth/sign-in/email", {
    method: "POST",
    body: { email: adminEmail, password: PASSWORD },
  });
  const signUp = await request("auth/sign-up/email", {
    method: "POST",
    body: { name: "Ana", email: `ana.${name}@ejemplo.com`, password: PASSWORD },
  });

  return {
    request,
    runTask: (path) =>
      request(path, { method: "POST", authorization: `Bearer ${process.env.CRON_SECRET}` }),
    get: (token) => app.get(token),
    sentEmails,
    cookieOf,
    adminCookie: cookieOf(signIn),
    customerCookie: cookieOf(signUp),
    close: () => app.close(),
  };
}

/** Anota cada email en `sentEmails` en lugar de enviarlo. */
function createEmailRecorder(sentEmails: Email[]): EmailSender {
  return {
    send: (email) => {
      sentEmails.push(email);
      return Promise.resolve();
    },
  };
}

let addressCount = 0;

/**
 * Una dirección que ningún otro pedido usó. Así, el límite de intentos no frena a los tests que
 * inician sesión muchas veces seguidas.
 */
export function createAddress(): string {
  addressCount++;
  return `10.0.${Math.floor(addressCount / 256)}.${addressCount % 256}`;
}

/** Un JPEG mínimo en base64. `mark` lo distingue de otro. */
export function createPhoto(mark: number, size = 100): string {
  const bytes = Buffer.alloc(size, mark);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes.toString("base64");
}

/** Lo que el navegador devuelve en cada pedido: solo el nombre y el valor de la cookie. */
function cookieOf(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}
