-- เพิ่มสนามที่ 4 ให้ตรงกับระบบจอง (/book รองรับ 4 สนาม)
INSERT OR IGNORE INTO courts (id, name, description, price_per_hour, is_active, sort_order, created_at) VALUES ('court-4', 'สนาม 4', NULL, 320, 1, 4, datetime('now'));
