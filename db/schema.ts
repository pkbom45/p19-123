import { sqliteTable, text, integer, primaryKey } from 'drizzle-orm/sqlite-core';
export const profiles = sqliteTable('profiles', { userId: text('user_id').primaryKey(), name: text('name').notNull(), phone: text('phone').notNull() });
export const settings = sqliteTable('settings', { key: text('key').primaryKey(), value: text('value').notNull() });
export const bookings = sqliteTable('bookings', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), name: text('name').notNull(), phone: text('phone').notNull(),
  date: text('date').notNull(), court: integer('court').notNull(), hours: text('hours').notNull(),
  subtotal: integer('subtotal').notNull(), discount: integer('discount').notNull(), total: integer('total').notNull(),
  status: text('status').notNull(), slipKey: text('slip_key'), slipName: text('slip_name'), createdAt: text('created_at').notNull(),
});
export const slots = sqliteTable('slots', { date: text('date').notNull(), court: integer('court').notNull(), hour: integer('hour').notNull(), bookingId: text('booking_id').notNull() }, t => [primaryKey({ columns: [t.date,t.court,t.hour] })]);

// ── Admin: court / pricing / inventory (data moved from p19-arena) ──
export const courts = sqliteTable('courts', {
  id: text('id').primaryKey(), name: text('name').notNull(), description: text('description'),
  pricePerHour: integer('price_per_hour').notNull().default(300), isActive: integer('is_active').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0), createdAt: text('created_at').notNull(),
});
export const priceRules = sqliteTable('price_rules', {
  id: text('id').primaryKey(), name: text('name').notNull(), days: text('days').notNull(),
  startTime: text('start_time').notNull(), endTime: text('end_time').notNull(),
  price: integer('price').notNull(), sortOrder: integer('sort_order').notNull().default(0), createdAt: text('created_at').notNull(),
});
export const timeSlots = sqliteTable('time_slots', {
  id: text('id').primaryKey(), startTime: text('start_time').notNull(), endTime: text('end_time').notNull(),
  dayOfWeek: integer('day_of_week').notNull(), isActive: integer('is_active').notNull().default(1), sortOrder: integer('sort_order').notNull().default(0),
});
export const rentalEquipment = sqliteTable('rental_equipment', {
  id: text('id').primaryKey(), name: text('name').notNull(), nameEn: text('name_en'),
  pricePerUnit: integer('price_per_unit').notNull(), isActive: integer('is_active').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0), createdAt: text('created_at').notNull(),
});

// ── Members / auth ──
export const users = sqliteTable('users', {
  id: text('id').primaryKey(), lineUserId: text('line_user_id'), lineDisplayName: text('line_display_name'),
  linePictureUrl: text('line_picture_url'), googleId: text('google_id'), googleName: text('google_name'),
  googlePictureUrl: text('google_picture_url'), name: text('name'), phone: text('phone'), email: text('email'),
  walletBalance: integer('wallet_balance').notNull().default(0), walletCode: text('wallet_code'),
  level: text('level').notNull().default('user'), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
});
export const topupRequests = sqliteTable('topup_requests', {
  id: text('id').primaryKey(), userId: text('user_id').notNull(), amount: integer('amount').notNull(),
  slipName: text('slip_name').notNull(), slipKey: text('slip_key').notNull(), status: text('status').notNull().default('pending'),
  verifyStatus: text('verify_status'), verifyCode: text('verify_code'), verifyAmount: integer('verify_amount'),
  verifyReceiver: text('verify_receiver'), verifyTransRef: text('verify_trans_ref'),
  verifiedAt: text('verified_at'), reviewedAt: text('reviewed_at'), createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(),
});
