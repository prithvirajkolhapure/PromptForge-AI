CREATE TABLE `prompts` (
	`owner` text NOT NULL,
	`id` text NOT NULL,
	`data` text NOT NULL,
	`updated` integer NOT NULL,
	`saved` integer NOT NULL,
	PRIMARY KEY(`owner`, `id`)
);
--> statement-breakpoint
CREATE INDEX `by_user_recency` ON `prompts` (`owner`,`updated`);