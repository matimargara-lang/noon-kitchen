CREATE TABLE "simulated_refunds" (
	"reference" uuid PRIMARY KEY NOT NULL,
	"charge_id" uuid NOT NULL,
	"amount" numeric(12, 2) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "refunds" DROP CONSTRAINT "refunds_payment_id_unique";--> statement-breakpoint
ALTER TABLE "refunds" ADD COLUMN "order_id" uuid;--> statement-breakpoint
ALTER TABLE "simulated_refunds" ADD CONSTRAINT "simulated_refunds_charge_id_simulated_charges_id_fk" FOREIGN KEY ("charge_id") REFERENCES "public"."simulated_charges"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "refunds_payment_id_index" ON "refunds" USING btree ("payment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "refunds_one_whole_payment_index" ON "refunds" USING btree ("payment_id") WHERE "refunds"."order_id" is null;--> statement-breakpoint
-- Lo que el proveedor simulado ya devolvió pasa a la tabla nueva antes de borrar la columna.
INSERT INTO "simulated_refunds" ("reference", "charge_id", "amount")
SELECT "refunds"."id", "simulated_charges"."id", "refunds"."amount"
FROM "refunds"
INNER JOIN "simulated_charges" ON "simulated_charges"."reference" = "refunds"."payment_id"
WHERE "simulated_charges"."refunded_at" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "simulated_charges" DROP COLUMN "refunded_at";--> statement-breakpoint
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_unique" UNIQUE("order_id");--> statement-breakpoint
-- Apunta a una tabla de otro módulo: se crea acá para que el código de «payments» no la importe.
ALTER TABLE "refunds" ADD CONSTRAINT "refunds_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id");
