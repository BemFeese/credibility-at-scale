CREATE TABLE `retailer_clicks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`retailer_id` integer NOT NULL,
	`referrer` text,
	`ip_hash` text,
	`user_agent_hash` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`retailer_id`) REFERENCES `retailer_links`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_retailer_clicks_retailer` ON `retailer_clicks` (`retailer_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `site_settings` ADD `analytics_script_url` text;