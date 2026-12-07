CREATE TABLE `admin_users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`role` text DEFAULT 'editor' NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`last_login_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "admin_users_role_check" CHECK("admin_users"."role" in ('admin','editor')),
	CONSTRAINT "admin_users_is_active_check" CHECK("admin_users"."is_active" in (0,1))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `admin_users_email_unique` ON `admin_users` (`email`);--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`actor_id` integer,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`detail_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`actor_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `idx_audit_created` ON `audit_log` (`created_at`);--> statement-breakpoint
CREATE TABLE `authors` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role` text,
	`photo_media_id` integer,
	`short_bio` text,
	`biography_md` text,
	`experience_json` text DEFAULT '[]' NOT NULL,
	`research_md` text,
	`interests_json` text DEFAULT '[]' NOT NULL,
	`speaking_md` text,
	`status` text DEFAULT 'draft' NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`photo_media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "authors_singleton" CHECK("authors"."id" = 1),
	CONSTRAINT "authors_status_check" CHECK("authors"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE TABLE `book` (
	`id` integer PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`subtitle` text NOT NULL,
	`short_description` text,
	`synopsis_full_md` text,
	`central_argument_md` text,
	`readership_md` text,
	`system_dynamics_md` text,
	`isbn` text,
	`publication_date` text,
	`publisher_id` integer,
	`cover_media_id` integer,
	`synopsis_media_id` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`publisher_id`) REFERENCES `publishers`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`cover_media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`synopsis_media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "book_singleton" CHECK("book"."id" = 1),
	CONSTRAINT "book_status_check" CHECK("book"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE TABLE `chapters` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`number` integer NOT NULL,
	`title` text NOT NULL,
	`summary` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `book`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "chapters_number_check" CHECK("chapters"."number" > 0),
	CONSTRAINT "chapters_status_check" CHECK("chapters"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `chapters_book_number_unique` ON `chapters` (`book_id`,`number`);--> statement-breakpoint
CREATE INDEX `idx_chapters_book` ON `chapters` (`book_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `contributions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`title` text NOT NULL,
	`body_md` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `book`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "contributions_status_check" CHECK("contributions"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE INDEX `idx_contrib_book` ON `contributions` (`book_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `enquiries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`organisation` text,
	`category` text NOT NULL,
	`subject` text NOT NULL,
	`message` text NOT NULL,
	`consent_at` text NOT NULL,
	`delivery_status` text DEFAULT 'queued' NOT NULL,
	`delivery_error` text,
	`ip_hash` text,
	`user_agent` text,
	`created_at` text NOT NULL,
	`handled_at` text,
	`notes` text,
	CONSTRAINT "enquiries_category_check" CHECK("enquiries"."category" in ('general','institutional-purchase','bulk-order','university-adoption','seminar','briefing','presentation','interview','speaking','press')),
	CONSTRAINT "enquiries_delivery_status_check" CHECK("enquiries"."delivery_status" in ('queued','sent','failed'))
);
--> statement-breakpoint
CREATE INDEX `idx_enquiries_created` ON `enquiries` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_enquiries_category` ON `enquiries` (`category`,`created_at`);--> statement-breakpoint
CREATE TABLE `excerpts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`title` text NOT NULL,
	`body_md` text NOT NULL,
	`source_note` text,
	`permission_note` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `book`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "excerpts_status_check" CHECK("excerpts"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE INDEX `idx_excerpts_book` ON `excerpts` (`book_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `frameworks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`book_id` integer NOT NULL,
	`key` text NOT NULL,
	`name` text NOT NULL,
	`tagline` text,
	`body_md` text,
	`caveat_md` text,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`book_id`) REFERENCES `book`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "frameworks_key_check" CHECK("frameworks"."key" in ('pcrg','fundmatch')),
	CONSTRAINT "frameworks_status_check" CHECK("frameworks"."status" in ('draft','awaiting_author','approved','published','archived'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `frameworks_key_unique` ON `frameworks` (`key`);--> statement-breakpoint
CREATE TABLE `insights` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`slug` text NOT NULL,
	`title` text NOT NULL,
	`summary` text,
	`body_md` text,
	`external_url` text,
	`category` text NOT NULL,
	`published_at` text,
	`featured_media_id` integer,
	`og_media_id` integer,
	`status` text DEFAULT 'draft' NOT NULL,
	`seo_title` text,
	`seo_description` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`featured_media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`og_media_id`) REFERENCES `media_assets`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "insights_category_check" CHECK("insights"."category" in ('announcement','article','interview','review','endorsement','event','press')),
	CONSTRAINT "insights_status_check" CHECK("insights"."status" in ('draft','awaiting_author','approved','published','archived')),
	CONSTRAINT "insights_external_url_check" CHECK("insights"."external_url" is null or "insights"."external_url" like 'https://%')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `insights_slug_unique` ON `insights` (`slug`);--> statement-breakpoint
CREATE INDEX `idx_insights_public` ON `insights` (`status`,`published_at`);--> statement-breakpoint
CREATE INDEX `idx_insights_category` ON `insights` (`category`,`status`);--> statement-breakpoint
CREATE TABLE `login_attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`identifier_hash` text NOT NULL,
	`ip_hash` text NOT NULL,
	`success` integer NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "login_attempts_success_check" CHECK("login_attempts"."success" in (0,1))
);
--> statement-breakpoint
CREATE INDEX `idx_login_attempts` ON `login_attempts` (`identifier_hash`,`created_at`);--> statement-breakpoint
CREATE TABLE `media_assets` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`filename` text NOT NULL,
	`stored_path` text NOT NULL,
	`mime` text NOT NULL,
	`bytes` integer NOT NULL,
	`width` integer,
	`height` integer,
	`alt` text DEFAULT '' NOT NULL,
	`kind` text NOT NULL,
	`variants_json` text DEFAULT '{}' NOT NULL,
	`checksum_sha256` text NOT NULL,
	`created_at` text NOT NULL,
	CONSTRAINT "media_bytes_check" CHECK("media_assets"."bytes" > 0),
	CONSTRAINT "media_kind_check" CHECK("media_assets"."kind" in ('cover','author','synopsis','press','insight','og'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_assets_stored_path_unique` ON `media_assets` (`stored_path`);--> statement-breakpoint
CREATE TABLE `publishers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`page_url` text,
	`is_active` integer DEFAULT 0 NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "publishers_is_active_check" CHECK("publishers"."is_active" in (0,1)),
	CONSTRAINT "publishers_active_requires_url" CHECK("publishers"."is_active" = 0 or ("publishers"."page_url" is not null and "publishers"."page_url" like 'https://%'))
);
--> statement-breakpoint
CREATE TABLE `retailer_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`platform` text NOT NULL,
	`label` text NOT NULL,
	`url` text NOT NULL,
	`format` text DEFAULT 'other' NOT NULL,
	`region` text,
	`priority` integer DEFAULT 100 NOT NULL,
	`is_active` integer DEFAULT 0 NOT NULL,
	`verified_at` text,
	`verified_by_admin_id` integer,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`verified_by_admin_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE set null,
	CONSTRAINT "retailer_links_url_check" CHECK("retailer_links"."url" like 'https://%'),
	CONSTRAINT "retailer_links_format_check" CHECK("retailer_links"."format" in ('hardback','paperback','ebook','audiobook','other')),
	CONSTRAINT "retailer_links_is_active_check" CHECK("retailer_links"."is_active" in (0,1)),
	CONSTRAINT "retailer_links_verified_before_active" CHECK("retailer_links"."is_active" = 0 or "retailer_links"."verified_at" is not null)
);
--> statement-breakpoint
CREATE INDEX `idx_retailers_public` ON `retailer_links` (`is_active`,`priority`);--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`token_hash` text NOT NULL,
	`user_id` integer NOT NULL,
	`expires_at` text NOT NULL,
	`created_at` text NOT NULL,
	`ip_hash` text,
	`user_agent` text,
	FOREIGN KEY (`user_id`) REFERENCES `admin_users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sessions_token_hash_unique` ON `sessions` (`token_hash`);--> statement-breakpoint
CREATE INDEX `idx_sessions_expiry` ON `sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `site_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`central_message` text NOT NULL,
	`hero_question` text,
	`hero_description` text,
	`contact_email` text,
	`press_email` text,
	`institutional_email` text,
	`newsletter_enabled` integer DEFAULT 0 NOT NULL,
	`analytics_provider` text DEFAULT 'none' NOT NULL,
	`analytics_id` text,
	`search_console_token` text,
	`default_seo_title` text,
	`default_seo_description` text,
	`updated_at` text NOT NULL,
	CONSTRAINT "site_settings_singleton" CHECK("site_settings"."id" = 1),
	CONSTRAINT "site_settings_newsletter_check" CHECK("site_settings"."newsletter_enabled" in (0,1)),
	CONSTRAINT "site_settings_analytics_check" CHECK("site_settings"."analytics_provider" in ('none','plausible','umami','ga4'))
);
--> statement-breakpoint
CREATE TABLE `social_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`platform` text NOT NULL,
	`url` text NOT NULL,
	`kind` text DEFAULT 'other' NOT NULL,
	`is_active` integer DEFAULT 0 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	CONSTRAINT "social_links_url_check" CHECK("social_links"."url" like 'https://%'),
	CONSTRAINT "social_links_kind_check" CHECK("social_links"."kind" in ('professional','video','academic','other')),
	CONSTRAINT "social_links_is_active_check" CHECK("social_links"."is_active" in (0,1))
);
--> statement-breakpoint
CREATE INDEX `idx_social_public` ON `social_links` (`is_active`,`sort_order`);--> statement-breakpoint
CREATE TABLE `subscribers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`consent_at` text NOT NULL,
	`confirm_token_hash` text,
	`confirmed_at` text,
	`unsubscribed_at` text,
	`source` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_email_unique` ON `subscribers` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `subscribers_confirm_token_hash_unique` ON `subscribers` (`confirm_token_hash`);--> statement-breakpoint
CREATE INDEX `idx_subscribers_confirmed` ON `subscribers` (`confirmed_at`);