CREATE TABLE "daily_dishes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"menu_id" uuid NOT NULL,
	"dish_id" uuid NOT NULL,
	"date" date NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"stock" integer NOT NULL,
	CONSTRAINT "daily_dishes_date_dish_unique" UNIQUE("date","dish_id"),
	CONSTRAINT "daily_dishes_price_check" CHECK ("daily_dishes"."price" > 0),
	CONSTRAINT "daily_dishes_stock_check" CHECK ("daily_dishes"."stock" >= 0)
);
--> statement-breakpoint
CREATE TABLE "weekly_menus" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"monday" date NOT NULL,
	"published_at" timestamp with time zone,
	CONSTRAINT "weekly_menus_monday_unique" UNIQUE("monday")
);
--> statement-breakpoint
ALTER TABLE "daily_dishes" ADD CONSTRAINT "daily_dishes_menu_id_weekly_menus_id_fk" FOREIGN KEY ("menu_id") REFERENCES "public"."weekly_menus"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_dishes" ADD CONSTRAINT "daily_dishes_dish_id_dishes_id_fk" FOREIGN KEY ("dish_id") REFERENCES "public"."dishes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "daily_dishes_menu_id_index" ON "daily_dishes" USING btree ("menu_id");