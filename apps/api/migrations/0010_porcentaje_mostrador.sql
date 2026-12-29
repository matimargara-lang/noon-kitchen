CREATE TABLE "stock_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"counter_percent" integer NOT NULL,
	CONSTRAINT "stock_settings_single_row_check" CHECK ("stock_settings"."id" = 1),
	CONSTRAINT "stock_settings_percent_check" CHECK ("stock_settings"."counter_percent" between 0 and 100)
);
--> statement-breakpoint
-- El porcentaje con el que empieza el local (RN-18).
INSERT INTO "stock_settings" ("counter_percent") VALUES (30);
