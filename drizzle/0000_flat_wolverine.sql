CREATE TABLE `episodeProgress` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`titleId` int NOT NULL,
	`episodeId` int NOT NULL,
	`watched` boolean NOT NULL DEFAULT true,
	`watchedAt` date,
	CONSTRAINT `episodeProgress_id` PRIMARY KEY(`id`),
	CONSTRAINT `progress_user_episode_unique` UNIQUE(`userId`,`episodeId`)
);
--> statement-breakpoint
CREATE TABLE `episodes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`titleId` int NOT NULL,
	`seasonId` int NOT NULL,
	`tmdbEpisodeId` int NOT NULL,
	`seasonNumber` int NOT NULL,
	`episodeNumber` int NOT NULL,
	`name` varchar(512),
	`overview` text,
	`airDate` varchar(32),
	`runtime` int,
	`stillPath` varchar(512),
	CONSTRAINT `episodes_id` PRIMARY KEY(`id`),
	CONSTRAINT `episodes_title_season_number_unique` UNIQUE(`titleId`,`seasonNumber`,`episodeNumber`)
);
--> statement-breakpoint
CREATE TABLE `libraryItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`titleId` int NOT NULL,
	`status` enum('watched','watchlist','watching','dropped') NOT NULL DEFAULT 'watchlist',
	`isFavorite` boolean NOT NULL DEFAULT false,
	`rating` int,
	`review` text,
	`addedAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `libraryItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `library_user_title_unique` UNIQUE(`userId`,`titleId`)
);
--> statement-breakpoint
CREATE TABLE `listItems` (
	`id` int AUTO_INCREMENT NOT NULL,
	`listId` int NOT NULL,
	`titleId` int NOT NULL,
	`position` int NOT NULL DEFAULT 0,
	`addedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `listItems_id` PRIMARY KEY(`id`),
	CONSTRAINT `list_items_unique` UNIQUE(`listId`,`titleId`)
);
--> statement-breakpoint
CREATE TABLE `lists` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(120) NOT NULL,
	`description` text,
	`isPublic` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lists_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `seasons` (
	`id` int AUTO_INCREMENT NOT NULL,
	`titleId` int NOT NULL,
	`tmdbSeasonId` int NOT NULL,
	`seasonNumber` int NOT NULL,
	`name` varchar(512),
	`overview` text,
	`airDate` varchar(32),
	`episodeCount` int NOT NULL DEFAULT 0,
	`posterPath` varchar(512),
	CONSTRAINT `seasons_id` PRIMARY KEY(`id`),
	CONSTRAINT `seasons_title_number_unique` UNIQUE(`titleId`,`seasonNumber`)
);
--> statement-breakpoint
CREATE TABLE `titles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`tmdbId` int NOT NULL,
	`mediaType` enum('movie','tv') NOT NULL,
	`title` varchar(512) NOT NULL,
	`originalTitle` varchar(512),
	`overview` text,
	`tagline` varchar(512),
	`posterPath` varchar(512),
	`backdropPath` varchar(512),
	`releaseDate` varchar(32),
	`year` int,
	`runtime` int,
	`numberOfSeasons` int,
	`numberOfEpisodes` int,
	`seriesStatus` varchar(64),
	`genres` json,
	`directors` json,
	`cast` json,
	`tmdbRating` varchar(16),
	`tmdbVotes` int,
	`originalLanguage` varchar(16),
	`homepage` varchar(512),
	`metadataUpdatedAt` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `titles_id` PRIMARY KEY(`id`),
	CONSTRAINT `titles_tmdb_unique` UNIQUE(`tmdbId`,`mediaType`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`openId` varchar(64) NOT NULL,
	`name` text,
	`email` varchar(320),
	`loginMethod` varchar(64),
	`role` enum('user','admin') NOT NULL DEFAULT 'user',
	`displayName` varchar(80),
	`avatarUrl` varchar(1024),
	`bio` text,
	`isPublic` boolean NOT NULL DEFAULT false,
	`theme` varchar(16) NOT NULL DEFAULT 'system',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	`lastSignedIn` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_openId_unique` UNIQUE(`openId`)
);
--> statement-breakpoint
CREATE TABLE `watchEntries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`titleId` int NOT NULL,
	`watchedAt` date NOT NULL,
	`rating` int,
	`review` text,
	`platform` varchar(120),
	`isRewatch` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `watchEntries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `progress_user_title_idx` ON `episodeProgress` (`userId`,`titleId`);--> statement-breakpoint
CREATE INDEX `episodes_title_idx` ON `episodes` (`titleId`);--> statement-breakpoint
CREATE INDEX `library_user_status_idx` ON `libraryItems` (`userId`,`status`);--> statement-breakpoint
CREATE INDEX `list_items_list_idx` ON `listItems` (`listId`);--> statement-breakpoint
CREATE INDEX `lists_user_idx` ON `lists` (`userId`);--> statement-breakpoint
CREATE INDEX `seasons_title_idx` ON `seasons` (`titleId`);--> statement-breakpoint
CREATE INDEX `entries_user_date_idx` ON `watchEntries` (`userId`,`watchedAt`);--> statement-breakpoint
CREATE INDEX `entries_title_idx` ON `watchEntries` (`userId`,`titleId`);