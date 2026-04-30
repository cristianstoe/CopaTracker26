import {
  boolean,
  index,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}

// ───────────────────────────────────────────────
// Auth tables
// Better Auth uses text user IDs and these core tables. We keep passwordHash
// nullable during the transition from the legacy email/password auth.
// ───────────────────────────────────────────────
export const users = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  passwordHash: text('password_hash'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const sessions = pgTable('session', {
  id: text('id').primaryKey(),
  token: text('token').notNull().unique(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  ipAddress: text('ip_address'),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('session_user_id_idx').on(table.userId),
}))

export const accounts = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('account_id').notNull(),
  providerId: text('provider_id').notNull(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  idToken: text('id_token'),
  accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  userIdIdx: index('account_user_id_idx').on(table.userId),
  providerAccountIdx: uniqueIndex('account_provider_account_idx').on(table.providerId, table.accountId),
}))

export const verifications = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  identifierIdx: index('verification_identifier_idx').on(table.identifier),
}))

export const usersRelations = relations(users, ({ many }) => ({
  albums: many(albumMembers),
  sessions: many(sessions),
  accounts: many(accounts),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}))

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Collections (e.g. "World Cup 2026")
// ───────────────────────────────────────────────
export const collections = pgTable('collections', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description'),
  year: integer('year'),
  sourceName: text('source_name'),
  sourceUrl: text('source_url'),
  totalStickers: integer('total_stickers').notNull().default(0),
  version: text('version'),
  importedAt: timestamp('imported_at', { withTimezone: true }),
  ...timestamps,
})

export const collectionsRelations = relations(collections, ({ many }) => ({
  stickers: many(stickers),
  albums: many(albums),
}))

// ───────────────────────────────────────────────
// Stickers
// ───────────────────────────────────────────────
export const stickers = pgTable('stickers', {
  id: serial('id').primaryKey(),
  collectionId: integer('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
  code: text('code').notNull(),
  title: text('title').notNull(),
  section: text('section').notNull(),
  groupName: text('group_name'),
  type: text('type').notNull(),
  team: text('team'),
  sortOrder: integer('sort_order').notNull(),
  sourceSection: text('source_section').notNull(),
  collectionScope: text('collection_scope', { enum: ['MAIN_ALBUM', 'OPTIONAL_EXTRA', 'EXCLUDED', 'NEEDS_MANUAL_REVIEW'] }).notNull().default('MAIN_ALBUM'),
  isPromo: boolean('is_promo').notNull().default(false),
  isFoil: boolean('is_foil').notNull().default(false),
  isBaseAlbum: boolean('is_base_album').notNull().default(false),
  isEnabled: boolean('is_enabled').notNull().default(true),
  ...timestamps,
}, (table) => ({
  collectionIdIdx: index('stickers_collection_id_idx').on(table.collectionId),
  collectionCodeIdx: uniqueIndex('stickers_collection_code_idx').on(table.collectionId, table.code),
  collectionScopeSortIdx: index('stickers_collection_scope_sort_idx').on(table.collectionId, table.collectionScope, table.sortOrder),
}))

export const stickersRelations = relations(stickers, ({ one, many }) => ({
  collection: one(collections, { fields: [stickers.collectionId], references: [collections.id] }),
  albumStickers: many(albumStickers),
}))

// ───────────────────────────────────────────────
// Albums
// ───────────────────────────────────────────────
export const albums = pgTable('albums', {
  id: serial('id').primaryKey(),
  collectionId: integer('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  inviteCode: text('invite_code').notNull().unique(),
  isPublic: boolean('is_public').notNull().default(false),
  ...timestamps,
}, (table) => ({
  collectionIdIdx: index('albums_collection_id_idx').on(table.collectionId),
}))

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

export const albumMembers = pgTable('album_members', {
  id: serial('id').primaryKey(),
  albumId: integer('album_id').notNull().references(() => albums.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  role: text('role', { enum: albumRoleEnum }).notNull().default('member'),
  joinedAt: timestamp('joined_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  albumIdIdx: index('album_members_album_id_idx').on(table.albumId),
  userIdIdx: index('album_members_user_id_idx').on(table.userId),
  albumUserIdx: uniqueIndex('album_members_album_user_idx').on(table.albumId, table.userId),
}))

export const albumMembersRelations = relations(albumMembers, ({ one }) => ({
  album: one(albums, { fields: [albumMembers.albumId], references: [albums.id] }),
  user: one(users, { fields: [albumMembers.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Album Stickers (quantities)
// ───────────────────────────────────────────────
export const albumStickers = pgTable('album_stickers', {
  id: serial('id').primaryKey(),
  albumId: integer('album_id').notNull().references(() => albums.id, { onDelete: 'cascade' }),
  stickerId: integer('sticker_id').notNull().references(() => stickers.id, { onDelete: 'cascade' }),
  quantity: integer('quantity').notNull().default(0),
  isMissing: boolean('is_missing').notNull().default(true),
  ...timestamps,
}, (table) => ({
  albumIdIdx: index('album_stickers_album_id_idx').on(table.albumId),
  stickerIdIdx: index('album_stickers_sticker_id_idx').on(table.stickerId),
  albumStickerIdx: uniqueIndex('album_stickers_album_sticker_idx').on(table.albumId, table.stickerId),
}))

export const albumStickersRelations = relations(albumStickers, ({ one }) => ({
  album: one(albums, { fields: [albumStickers.albumId], references: [albums.id] }),
  sticker: one(stickers, { fields: [albumStickers.stickerId], references: [stickers.id] }),
}))

// ───────────────────────────────────────────────
// Album Events (history)
// ───────────────────────────────────────────────
export const eventTypeEnum = ['sticker_added', 'sticker_removed', 'member_joined', 'member_left', 'album_created', 'album_updated'] as const

export const albumEvents = pgTable('album_events', {
  id: serial('id').primaryKey(),
  albumId: integer('album_id').notNull().references(() => albums.id, { onDelete: 'cascade' }),
  userId: text('user_id').references(() => users.id, { onDelete: 'set null' }),
  type: text('type', { enum: eventTypeEnum }).notNull(),
  payload: text('payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  albumIdCreatedAtIdx: index('album_events_album_id_created_at_idx').on(table.albumId, table.createdAt),
  userIdIdx: index('album_events_user_id_idx').on(table.userId),
}))

export const albumEventsRelations = relations(albumEvents, ({ one }) => ({
  album: one(albums, { fields: [albumEvents.albumId], references: [albums.id] }),
  user: one(users, { fields: [albumEvents.userId], references: [users.id] }),
}))

// ───────────────────────────────────────────────
// Import Runs
// ───────────────────────────────────────────────
export const importStatusEnum = ['pending', 'processing', 'completed', 'failed'] as const

export const importRuns = pgTable('import_runs', {
  id: serial('id').primaryKey(),
  collectionId: integer('collection_id').notNull().references(() => collections.id, { onDelete: 'cascade' }),
  source: text('source').notNull(),
  totalRecords: integer('total_records').notNull().default(0),
  processedRecords: integer('processed_records').notNull().default(0),
  status: text('status', { enum: importStatusEnum }).notNull().default('pending'),
  errorMessage: text('error_message'),
  startedAt: timestamp('started_at', { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }),
}, (table) => ({
  collectionIdIdx: index('import_runs_collection_id_idx').on(table.collectionId),
}))

export const importRunsRelations = relations(importRuns, ({ one, many }) => ({
  collection: one(collections, { fields: [importRuns.collectionId], references: [collections.id] }),
  auditItems: many(importAuditItems),
}))

// ───────────────────────────────────────────────
// Import Audit Items
// ───────────────────────────────────────────────
export const auditActionEnum = ['inserted', 'updated', 'skipped', 'failed'] as const

export const importAuditItems = pgTable('import_audit_items', {
  id: serial('id').primaryKey(),
  importRunId: integer('import_run_id').notNull().references(() => importRuns.id, { onDelete: 'cascade' }),
  stickerNumber: text('sticker_number').notNull(),
  action: text('action', { enum: auditActionEnum }).notNull(),
  reason: text('reason'),
  payload: text('payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (table) => ({
  importRunIdIdx: index('import_audit_items_import_run_id_idx').on(table.importRunId),
}))

export const importAuditItemsRelations = relations(importAuditItems, ({ one }) => ({
  importRun: one(importRuns, { fields: [importAuditItems.importRunId], references: [importRuns.id] }),
}))
