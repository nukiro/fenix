ALTER TABLE "surveys" ADD COLUMN "token_hash" text NOT NULL;--> statement-breakpoint
ALTER TABLE "surveys" ADD COLUMN "expires_at" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "surveys" ADD CONSTRAINT "surveys_token_hash_unique" UNIQUE("token_hash");