CREATE TABLE `shop_categories` (
`id` text PRIMARY KEY NOT NULL,
`label` text NOT NULL,
`label_en` text,
`emoji` text,
`is_active` integer DEFAULT 1 NOT NULL,
`sort_order` integer DEFAULT 0 NOT NULL,
`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shop_products` (
`id` text PRIMARY KEY NOT NULL,
`name` text NOT NULL,
`name_en` text,
`category` text NOT NULL,
`price` integer NOT NULL,
`stock_start` integer DEFAULT 0 NOT NULL,
`cost_price` integer DEFAULT 0 NOT NULL,
`unit` text DEFAULT 'ชิ้น' NOT NULL,
`emoji` text,
`barcode` text,
`is_active` integer DEFAULT 1 NOT NULL,
`sort_order` integer DEFAULT 0 NOT NULL,
`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shop_receipts` (
`id` text PRIMARY KEY NOT NULL,
`code` text UNIQUE,
`no` integer NOT NULL,
`subtotal` integer NOT NULL,
`discount` integer DEFAULT 0 NOT NULL,
`total` integer NOT NULL,
`method` text NOT NULL,
`received` integer NOT NULL,
`change` integer DEFAULT 0 NOT NULL,
`item_count` integer NOT NULL,
`sold_at` text NOT NULL,
`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `shop_receipt_items` (
`id` text PRIMARY KEY NOT NULL,
`receipt_id` text NOT NULL,
`name` text NOT NULL,
`qty` integer NOT NULL,
`price` integer NOT NULL,
`note` text
);
--> statement-breakpoint
CREATE INDEX `idx_receipt_items` ON `shop_receipt_items` (`receipt_id`);
--> statement-breakpoint
INSERT INTO `shop_categories` (`id`,`label`,`label_en`,`emoji`,`sort_order`,`created_at`) VALUES
 ('cloth','เสื้อผ้า','Cloth','👕',0,'2026-01-01T00:00:00.000Z'),
 ('racket','แร็กเก็ต & อุปกรณ์','Racket & Gear','🏓',1,'2026-01-01T00:00:00.000Z'),
 ('food','อาหาร & ขนม','Food & Snack','🥤',2,'2026-01-01T00:00:00.000Z'),
 ('other','อื่นๆ','other',NULL,3,'2026-01-01T00:00:00.000Z'),
 ('rental','เช่า','Rental','🏸',3,'2026-01-01T00:00:00.000Z'),
 ('coach','โค้ช','Coach','🎾',4,'2026-01-01T00:00:00.000Z');
--> statement-breakpoint
INSERT INTO `shop_products` (`id`,`name`,`name_en`,`category`,`price`,`unit`,`emoji`,`sort_order`,`created_at`) VALUES
 ('sp-1','เสื้อยืด P19 Dry-Fit (แขนสั้น)','P19 Dry-Fit T-Shirt SS','cloth',390,'ตัว','👕',1,'2026-01-01T00:00:00.000Z'),
 ('sp-2','เสื้อโปโล P19 Team','P19 Team Polo','cloth',590,'ตัว','👔',2,'2026-01-01T00:00:00.000Z'),
 ('sp-3','หมวกแก๊ป P19','P19 Cap','cloth',290,'ใบ','🧢',3,'2026-01-01T00:00:00.000Z'),
 ('sp-4','ถุงเท้ากีฬา (คู่)','Sport Socks (pair)','cloth',120,'คู่','🧦',4,'2026-01-01T00:00:00.000Z'),
 ('sp-5','โค้ชต้น (Coach Ton)','Coach Ton','coach',600,'ชั่วโมง','🎾',1,'2026-01-01T00:00:00.000Z'),
 ('sp-6','โค้ชเมย์ (Coach May)','Coach May','coach',800,'ชั่วโมง','🎾',2,'2026-01-01T00:00:00.000Z'),
 ('sp-7','น้ำเปล่า 600 มล.','Drinking Water 600ml','food',15,'ขวด','💧',10,'2026-01-01T00:00:00.000Z'),
 ('sp-8','เครื่องดื่มเกลือแร่','Electrolyte Drink','food',25,'ขวด','🥤',11,'2026-01-01T00:00:00.000Z'),
 ('sp-9','กาแฟกระป๋อง','Canned Coffee','food',35,'กระป๋อง','☕',12,'2026-01-01T00:00:00.000Z'),
 ('sp-10','มันฝรั่งทอดกรอบ','Potato Chips','food',25,'ซอง','🍟',13,'2026-01-01T00:00:00.000Z'),
 ('sp-11','กล้วยหอม','Banana','food',15,'ลูก','🍌',14,'2026-01-01T00:00:00.000Z'),
 ('sp-12','แร็กเก็ตเริ่มต้น (คาร์บอน)','Beginner Carbon Racket','racket',1890,'อัน','🏓',5,'2026-01-01T00:00:00.000Z'),
 ('sp-13','แร็กเก็ต PRO รุ่นแข่งขัน','PRO Competition Racket','racket',3900,'อัน','🎾',6,'2026-01-01T00:00:00.000Z'),
 ('sp-14','เทปพันด้าม (Overgrip)','Overgrip Tape','racket',90,'ม้วน','🎗️',7,'2026-01-01T00:00:00.000Z'),
 ('sp-15','ลูกพิคเคิลบอล (แพ็ก 3 ลูก)','Pickleball (pack of 3)','racket',350,'แพ็ก','🟡',8,'2026-01-01T00:00:00.000Z'),
 ('sp-16','กระเป๋าแร็กเก็ต P19','P19 Racket Bag','racket',790,'ใบ','🎒',9,'2026-01-01T00:00:00.000Z'),
 ('sp-17','แร็กเก็ตพิคเคิลบอล','Pickleball Racket','rental',100,'ชิ้น','🏸',1,'2026-01-01T00:00:00.000Z');
