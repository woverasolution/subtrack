ALTER TABLE "reminder_logs" ADD COLUMN "provider_message_id" text;--> statement-breakpoint
ALTER TABLE "reminder_logs" ADD COLUMN "provider_status" text;--> statement-breakpoint
ALTER TABLE "reminder_logs" ADD COLUMN "provider_status_checked_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "reminder_logs_channel_sent_at_idx" ON "reminder_logs" USING btree ("channel","sent_at");