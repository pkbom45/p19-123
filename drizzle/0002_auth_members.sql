CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`line_user_id` text UNIQUE,
	`line_display_name` text,
	`line_picture_url` text,
	`google_id` text UNIQUE,
	`google_name` text,
	`google_picture_url` text,
	`name` text,
	`phone` text,
	`email` text,
	`wallet_balance` integer DEFAULT 0 NOT NULL,
	`wallet_code` text UNIQUE,
	`level` text DEFAULT 'user' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `topup_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`amount` integer NOT NULL,
	`slip_name` text NOT NULL,
	`slip_key` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`verify_status` text,
	`verify_code` text,
	`verify_amount` integer,
	`verify_receiver` text,
	`verify_trans_ref` text,
	`verified_at` text,
	`reviewed_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_topup_status` ON `topup_requests` (`status`, `created_at`);
--> statement-breakpoint
CREATE INDEX `idx_topup_user` ON `topup_requests` (`user_id`, `created_at`);
