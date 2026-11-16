-- Sync pricing to the /book master scheme:
--   off-peak 320/hr · peak 450/hr (weekday 17:00-22:00 + weekend all day)
DELETE FROM price_rules;
--> statement-breakpoint
INSERT INTO price_rules (id, name, days, start_time, end_time, price, sort_order, created_at) VALUES ('pr-weekday-off', 'จันทร์-ศุกร์ (Off-peak)', '1,2,3,4,5', '07:00', '17:00', 320, 1, datetime('now'));
--> statement-breakpoint
INSERT INTO price_rules (id, name, days, start_time, end_time, price, sort_order, created_at) VALUES ('pr-weekday-peak', 'จันทร์-ศุกร์ (Peak)', '1,2,3,4,5', '17:00', '22:00', 450, 2, datetime('now'));
--> statement-breakpoint
INSERT INTO price_rules (id, name, days, start_time, end_time, price, sort_order, created_at) VALUES ('pr-weekend', 'เสาร์-อาทิตย์ (Peak)', '0,6', '07:00', '22:00', 450, 3, datetime('now'));
--> statement-breakpoint
UPDATE courts SET price_per_hour = 320;
