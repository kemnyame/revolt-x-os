CREATE TABLE `factors` (
	`id` text PRIMARY KEY NOT NULL,
	`secret` text NOT NULL,
	`recovery` text NOT NULL,
	`active` integer NOT NULL,
	`counter` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `grants` (
	`id` text PRIMARY KEY NOT NULL,
	`account` text NOT NULL,
	`last` integer NOT NULL,
	FOREIGN KEY (`account`) REFERENCES `factors`(`id`) ON UPDATE no action ON DELETE cascade
);
