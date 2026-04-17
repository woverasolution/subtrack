-- Custom SQL migration: clients become companies; client_contacts become people.
-- Order matters: backfill contact.name from clients.name BEFORE overwriting clients.name with company_name.

-- 1. Add the new person-shaped columns to client_contacts (nullable for now).
ALTER TABLE "client_contacts" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "client_contacts" ADD COLUMN "role" text;--> statement-breakpoint
ALTER TABLE "client_contacts" ADD COLUMN "email" text;--> statement-breakpoint
ALTER TABLE "client_contacts" ADD COLUMN "phone" text;--> statement-breakpoint

-- 2. Backfill email/phone from the old (type, value) pair.
UPDATE "client_contacts" SET "email" = "value" WHERE "type" = 'email';--> statement-breakpoint
UPDATE "client_contacts" SET "phone" = "value" WHERE "type" = 'phone';--> statement-breakpoint

-- 3. Backfill role from the old label.
UPDATE "client_contacts" SET "role" = "label";--> statement-breakpoint

-- 4. Backfill the contact's person name from the parent client's old name
--    (which, under the old model, represented the primary person at the client).
UPDATE "client_contacts" cc
SET "name" = c."name"
FROM "clients" c
WHERE cc."client_id" = c."id";--> statement-breakpoint

-- 5. Enforce the new contract on client_contacts.
ALTER TABLE "client_contacts" ALTER COLUMN "name" SET NOT NULL;--> statement-breakpoint

-- 6. Drop the old columns from client_contacts.
ALTER TABLE "client_contacts" DROP COLUMN "label";--> statement-breakpoint
ALTER TABLE "client_contacts" DROP COLUMN "value";--> statement-breakpoint
ALTER TABLE "client_contacts" DROP COLUMN "type";--> statement-breakpoint

-- 7. Clients: name becomes the company name. Prefer the existing company_name when set;
--    otherwise keep the old name as a best-effort placeholder for the company.
UPDATE "clients" SET "name" = "company_name" WHERE "company_name" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "clients" DROP COLUMN "company_name";
