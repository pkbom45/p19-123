CREATE TABLE `courts` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`price_per_hour` integer DEFAULT 300 NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `price_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`days` text NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`price` integer NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `time_slots` (
	`id` text PRIMARY KEY NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`day_of_week` integer NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE `rental_equipment` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`name_en` text,
	`price_per_unit` integer NOT NULL,
	`is_active` integer DEFAULT 1 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
INSERT INTO `courts` (`id`,`name`,`description`,`price_per_hour`,`is_active`,`sort_order`,`created_at`) VALUES
 ('court-1','สนาม 1','P19 Pickleball Court A',300,1,1,'2026-01-01T00:00:00.000Z'),
 ('court-2','สนาม 2','P19 Pickleball Court B',300,1,2,'2026-01-01T00:00:00.000Z'),
 ('court-3','สนาม 3','P19 Pickleball Court C',400,1,3,'2026-01-01T00:00:00.000Z');
--> statement-breakpoint
INSERT INTO `price_rules` (`id`,`name`,`days`,`start_time`,`end_time`,`price`,`sort_order`,`created_at`) VALUES
 ('pr-weekday','จันทร์ - ศุกร์ (Mon-Fri)','1,2,3,4,5','07:00','22:00',300,1,'2026-01-01T00:00:00.000Z'),
 ('pr-weekend','เสาร์ - อาทิตย์ (Sat-Sun)','0,6','07:00','22:00',400,2,'2026-01-01T00:00:00.000Z');
--> statement-breakpoint
INSERT INTO `rental_equipment` (`id`,`name`,`name_en`,`price_per_unit`,`is_active`,`sort_order`,`created_at`) VALUES
 ('eq-racket','แร็กเก็ตพิคเคิลบอล','Pickleball Racket',100,1,1,'2026-01-01T00:00:00.000Z');
--> statement-breakpoint
INSERT INTO `time_slots` (`id`,`start_time`,`end_time`,`day_of_week`,`is_active`,`sort_order`)
SELECT 'ts-'||d.day||'-'||s.n, s.st, s.et, d.day, 1, s.n
FROM (SELECT 0 AS day UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5 UNION ALL SELECT 6) d
CROSS JOIN (
  SELECT 1 AS n,'08:00' AS st,'09:00' AS et UNION ALL SELECT 2,'09:00','10:00' UNION ALL SELECT 3,'10:00','11:00'
  UNION ALL SELECT 4,'11:00','12:00' UNION ALL SELECT 5,'13:00','14:00' UNION ALL SELECT 6,'14:00','15:00'
  UNION ALL SELECT 7,'15:00','16:00' UNION ALL SELECT 8,'16:00','17:00' UNION ALL SELECT 9,'17:00','18:00'
  UNION ALL SELECT 10,'18:00','19:00' UNION ALL SELECT 11,'19:00','20:00' UNION ALL SELECT 12,'20:00','21:00'
) s;
