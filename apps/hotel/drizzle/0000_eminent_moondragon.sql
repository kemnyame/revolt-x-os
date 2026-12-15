CREATE TABLE `access_logs` (
	`id` integer PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`at` text NOT NULL,
	`action` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `allocations` (
	`slot` text PRIMARY KEY NOT NULL,
	`record` text NOT NULL,
	FOREIGN KEY (`record`) REFERENCES `records`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `allocated_to` ON `allocations` (`record`);--> statement-breakpoint
CREATE TABLE `commits` (
	`revision` integer PRIMARY KEY NOT NULL,
	`request` text NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`at` text NOT NULL,
	`target` text NOT NULL,
	`details` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `commits_request_unique` ON `commits` (`request`);--> statement-breakpoint
CREATE TABLE `rate_buckets` (
	`id` text PRIMARY KEY NOT NULL,
	`n` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `records` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`data` text NOT NULL,
	`revision` integer NOT NULL,
	`natural_key` text,
	FOREIGN KEY (`revision`) REFERENCES `commits`(`revision`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `by_kind` ON `records` (`kind`);--> statement-breakpoint
CREATE UNIQUE INDEX `business_key` ON `records` (`kind`,`natural_key`);--> statement-breakpoint
CREATE TABLE `leases` (
	`id` text PRIMARY KEY NOT NULL,
	`seen` integer NOT NULL,
	`verified` integer NOT NULL
);
