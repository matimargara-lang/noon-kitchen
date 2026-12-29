import { Injectable } from "@nestjs/common";
import { readEnv } from "../../../shared/config/env.js";
import type { Transaction } from "../../../shared/database/index.js";
import { ContactsService } from "../../identity/index.js";
import { EmailOutbox } from "../../notifications/index.js";

const HOURS_TO_SEND = 24;
const MS_PER_HOUR = 3_600_000;

/** Lo que todo aviso necesita saber de quien lo recibe. */
export interface Recipient {
  name: string;
  ordersUrl: string;
}

/** Le avisa a un cliente algo de su pedido, con el email anotado junto con el cambio. */
@Injectable()
export class OrderNoticesService {
  constructor(
    private readonly contactsService: ContactsService,
    private readonly emailOutbox: EmailOutbox,
  ) {}

  async add(
    transaction: Transaction,
    { userId, now }: { userId: string; now: Date },
    describe: (recipient: Recipient) => { subject: string; text: string },
  ): Promise<void> {
    const contact = (await this.contactsService.find([userId], transaction)).get(userId);
    if (!contact) throw new Error("El pedido es de una cuenta que no existe.");
    const ordersUrl = new URL("/mis-pedidos", readEnv().WEB_URL).href;
    const expiresAt = new Date(now.getTime() + HOURS_TO_SEND * MS_PER_HOUR);
    const notice = describe({ name: contact.name, ordersUrl });
    await this.emailOutbox.add(transaction, [{ to: contact.email, ...notice, expiresAt }]);
  }
}
