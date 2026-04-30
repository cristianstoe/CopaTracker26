import { sqliteTable, integer, text, uniqueIndex, primaryKey } from 'drizzle-orm/sqlite-core'
import { relations } from 'drizzle-orm'

// ───────────────────────────────────────────────
// Users
// ───────────────────────────────────────────────
export const users = sqliteTable('users', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const usersRelations = relations(users, ({ many }) => ({
  albums: many(albumMembers),
  sessions: many(sessions),
}))

// ───────────────────────────────────────────────
// Sessions (cookie-based)
// ───────────────────────────────────────────────
export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: integer('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer('expires_at', { mode: 'timestamp_ms' }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Collections (e.g. "World Cup 2026")
// ───────────────────────────────────────────────
export const collections = sqliteTable('collections', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  year: integer('year'),
  sourceName: text('source_name'),
  sourceUrl: text('source_url'),
  totalStickers: integer('total_stickers').notNull().default(0),
  version: text('version'),
  importedAt: integer('imported_at', { mode: 'timestamp_ms' }),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const collectionsRelations = relations(collections, ({ many }) => ({
  stickers: many(stickers),
  albums: many(albums),
}))

// ───────────────────────────────────────────────
// Stickers
// ───────────────────────────────────────────────
export const stickers = sqliteTable('stickers', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  collectionId: integer('collection_id', { mode: 'number' }).notNull().references(() => collections.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  title: text('title').notNull(),
  section: text('section').notNull(),
  groupName: text('group_name'),
  type: text('type').notNull(),
  team: text('team'),
  sortOrder: integer('sort_order').notNull(),
  sourceSection: text('source_section').notNull(),
  collectionScope: text('collection_scope', { enum: ['MAIN_ALBUM', 'OPTIONAL_EXTRA', 'EXCLUDED', 'NEEDS_MANUAL_REVIEW'] }).notNull().default('MAIN_ALBUM'),
  isPromo: integer('is_promo', { mode: 'boolean' }).notNull().default(false),
  isFoil: integer('is_foil', { mode: 'boolean' }).notNull().default(false),
  isBaseAlbum: integer('is_base_album', { mode: 'boolean' }).notNull().default(false),
  isEnabled: integer('is_enabled', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  uniqCollectionCode: uniqueIndex('stickers_collection_code_idx').on(table.collectionId, table.code),
}))

export const stickersRelations = relations(stickers, ({ one, many }) => ({
  collection: one(collections, { fields: [stickers.collectionId], references: [collections.id] }),
  albumStickers: many(albumStickers),
}))

// ───────────────────────────────────────────────
// Albums
// ───────────────────────────────────────────────
export const albums = sqliteTable('albums', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  collectionId: integer('collection_id', { mode: 'number' }).notNull().references(() => collections.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  isPublic: integer('is_public', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const albumsRelations = relations(albums, ({ one, many }) => ({
  collection: one(collections, { fields: [albums.collectionId], references: [collections.id] }),
  members: many(albumMembers),
  albumStickers: many(albumStickers),
  events: many(albumEvents),
}))

// ───────────────────────────────────────────────
// Album Members
// ───────────────────────────────────────────────
export const albumRoleEnum = ['owner', 'admin', 'member'] as const

export const albumMembers = sqliteTable('album_members', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  albumId: integer('album_id', { mode: 'number' }).notNull().references(() => albums.id, { onDelete: 'cascade' }),
  userId: integer('user_id', { mode: 'number' }).notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role', { enum: albumRoleEnum }).notNull().default('member'),
  joinedAt: integer('joined_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  uniqAlbumUser: uniqueIndex('album_members_album_user_idx').on(table.albumId, table.userId),
}))

export const albumMembersRelations = relations(albumMembers, ({ one }) => ({
  album: one(albums, { fields: [albumMembers.albumId], references: [albums.id] }),
  user: one(users, { fields: [albumMembers.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Album Stickers (quantities)
// ───────────────────────────────────────────────
export const albumStickers = sqliteTable('album_stickers', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  albumId: integer('album_id', { mode: 'number' }).notNull().references(() => albums.id, { onDelete: 'cascade' }),
  stickerId: integer('sticker_id', { mode: 'number' }).notNull().references(() => stickers.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(0),
  isMissing: integer('is_missing', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
}, (table) => ({
  uniqAlbumSticker: uniqueIndex('album_stickers_album_sticker_idx').on(table.albumId, table.stickerId),
}))

export const albumStickersRelations = relations(albumStickers, ({ one }) => ({
  album: one(albums, { fields: [albumStickers.albumId], references: [albums.id] }),
  sticker: one(stickers, { fields: [albumStickers.stickerId], references: [stickers.id] }),
}))

// ───────────────────────────────────────────────
// Album Events (history)
// ───────────────────────────────────────────────
export const eventTypeEnum = ['sticker_added', 'sticker_removed', 'member_joined', 'member_left', 'album_created', 'album_updated'] as const

export const albumEvents = sqliteTable('album_events', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  albumId: integer('album_id', { mode: 'number' }).notNull().references(() => albums.id, { onDelete: 'cascade' }),
  userId: integer('user_id', { mode: 'number' }).references(() => users.id, { onDelete: 'set null' }),
  type: text('type', { enum: eventTypeEnum }).notNull(),
  payload: text('payload'), // JSON string
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const albumEventsRelations = relations(albumEvents, ({ one }) => ({
  album: one(albums, { fields: [albumEvents.albumId], references: [albums.id] }),
  user: one(users, { fields: [albumEvents.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Import Runs
// ───────────────────────────────────────────────
export const importStatusEnum = ['pending', 'processing', 'completed', 'failed'] as const

export const importRuns = sqliteTable('import_runs', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  collectionId: integer('collection_id', { mode: 'number' }).notNull().references(() => collections.id, { onDelete: 'cascade' }),
  source: text('source').notNull(), // e.g. 'laststicker_json'
  totalRecords: integer('total_records').notNull().default(0),
  processedRecords: integer('processed_records').notNull().default(0),
  status: text('status', { enum: importStatusEnum }).notNull().default('pending'),
  errorMessage: text('error_message'),
  startedAt: integer('started_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
  completedAt: integer('completed_at', { mode: 'timestamp_ms' }),
})

export const importRunsRelations = relations(importRuns, ({ one, many }) => ({
  collection: one(collections, { fields: [importRuns.collectionId], references: [collections.id] }),
  auditItems: many(importAuditItems),
}))

// ───────────────────────────────────────────────
// Import Audit Items
// ───────────────────────────────────────────────
export const auditActionEnum = ['inserted', 'updated', 'skipped', 'failed'] as const

export const importAuditItems = sqliteTable('import_audit_items', {
  id: integer('id', { mode: 'number' }).primaryKey({ autoIncrement: true }),
  importRunId: integer('import_run_id', { mode: 'number' }).notNull().references(() => importRuns.id, { onDelete: 'cascade' }),
  stickerNumber: text('sticker_number').notNull(),
  action: text('action', { enum: auditActionEnum }).notNull(),
  reason: text('reason'),
  payload: text('payload'), // JSON string of the raw data
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).$defaultFn(() => new Date()).notNull(),
})

export const importAuditItemsRelations = relations(importAuditItems, ({ one }) => ({
  importRun: one(importRuns, { fields: [importAuditItems.importRunId], references: [importRuns.id] }),
}))
