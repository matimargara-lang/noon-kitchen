CREATE TABLE "demo_accounts" (
	"visitor_id" uuid NOT NULL,
	"role" text NOT NULL,
	"user_id" uuid NOT NULL,
	CONSTRAINT "demo_accounts_visitor_id_role_pk" PRIMARY KEY("visitor_id","role"),
	CONSTRAINT "demo_accounts_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
-- Apunta a una tabla de otro módulo: se crea acá para que el código de «demo» no la importe.
ALTER TABLE "demo_accounts" ADD CONSTRAINT "demo_accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade;
