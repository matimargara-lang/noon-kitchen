CREATE TABLE "pickup_settings" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"opens_at" time NOT NULL,
	"closes_at" time NOT NULL,
	"slot_minutes" integer NOT NULL,
	"slot_capacity" integer NOT NULL,
	CONSTRAINT "pickup_settings_single_row_check" CHECK ("pickup_settings"."id" = 1),
	CONSTRAINT "pickup_settings_hours_check" CHECK ("pickup_settings"."closes_at" > "pickup_settings"."opens_at"),
	CONSTRAINT "pickup_settings_minutes_check" CHECK ("pickup_settings"."slot_minutes" > 0),
	CONSTRAINT "pickup_settings_capacity_check" CHECK ("pickup_settings"."slot_capacity" > 0)
);
--> statement-breakpoint
-- El horario, la duración y el cupo con los que empieza el local (RN-04).
INSERT INTO "pickup_settings" ("opens_at", "closes_at", "slot_minutes", "slot_capacity") VALUES ('11:30', '15:00', 15, 4);
