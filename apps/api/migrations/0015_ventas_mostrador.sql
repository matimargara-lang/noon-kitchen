CREATE TABLE "counter_sale_lines" (
	"sale_id" uuid NOT NULL,
	"daily_dish_id" uuid NOT NULL,
	"quantity" integer NOT NULL,
	"unit_price" numeric(10, 2) NOT NULL,
	CONSTRAINT "counter_sale_lines_sale_id_daily_dish_id_pk" PRIMARY KEY("sale_id","daily_dish_id"),
	CONSTRAINT "counter_sale_lines_quantity_check" CHECK ("counter_sale_lines"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "counter_sales" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"payment_method" text NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "counter_sale_lines" ADD CONSTRAINT "counter_sale_lines_sale_id_counter_sales_id_fk" FOREIGN KEY ("sale_id") REFERENCES "public"."counter_sales"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "counter_sale_lines_daily_dish_id_index" ON "counter_sale_lines" USING btree ("daily_dish_id");--> statement-breakpoint
-- Apuntan a tablas de otros módulos: se crean acá para que el código de «orders» no las importe.
ALTER TABLE "counter_sales" ADD CONSTRAINT "counter_sales_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id");
--> statement-breakpoint
ALTER TABLE "counter_sale_lines" ADD CONSTRAINT "counter_sale_lines_daily_dish_id_daily_dishes_id_fk" FOREIGN KEY ("daily_dish_id") REFERENCES "public"."daily_dishes"("id");
