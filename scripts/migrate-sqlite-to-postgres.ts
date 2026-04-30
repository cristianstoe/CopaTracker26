import 'dotenv/config'
import Database from 'better-sqlite3'
import postgres from 'postgres'

const cliSqlite = process.argv.find(a => a.startsWith('--sqlite='))?.split('=')[1]
const cliPostgres = process.argv.find(a => a.startsWith('--postgres='))?.split('=')[1]
const envPostgres = process.env.POSTGRES_DATABASE_URL || (process.env.DATABASE_URL?.startsWith('postgres') ? process.env.DATABASE_URL : undefined)

const SQLITE_PATH = process.env.SQLITE_DATABASE_URL || cliSqlite || 'apps/server/data/album.sqlite'
const POSTGRES_URL = cliPostgres || envPostgres || 'postgres://copatracker26:copatracker26@127.0.0.1:5433/copatracker26'
const FORCE = process.argv.includes('--force')

const pg = postgres(POSTGRES_URL, {
  max: 1,
  prepare: false,
  ssl: process.env.DATABASE_SSL === 'true' || POSTGRES_URL.includes('sslmode=require') ? 'require' : false,
})

const sqlite = new Database(SQLITE_PATH, { readonly: true })

function hasTable(name: string): boolean {
  const row = sqlite.prepare("select name from sqlite_master where type = 'table' and name = ?").get(name)
  return Boolean(row)
}

function all<T = any>(table: string): T[] {
  if (!hasTable(table)) return []
  return sqlite.prepare(`select * from ${table}`).all() as T[]
}

function legacyUserId(id: number): string {
  return `legacy_${id}`
}

function date(value: number | string | null | undefined): Date | null {
  if (value == null) return null
  if (typeof value === 'number') return new Date(value)
  const parsed = Number(value)
  return Number.isFinite(parsed) ? new Date(parsed) : new Date(value)
}

function requiredDate(value: number | string | null | undefined): Date {
  return date(value) ?? new Date()
}

function bool(value: number | boolean | null | undefined): boolean {
  return value === true || value === 1
}

async function ensureTargetIsEmpty() {
  const tables = ['album_events', 'album_members', 'album_stickers', 'albums', 'stickers', 'collections', 'session', 'account', 'user']
  const counts = await Promise.all(tables.map(async (table) => {
    const [row] = await pg.unsafe(`select count(*)::int as count from "${table}"`)
    return { table, count: row.count as number }
  }))

  const populated = counts.filter(row => row.count > 0)
  if (populated.length > 0 && !FORCE) {
    console.error('Postgres ja contem dados. Rode com --force para limpar e importar novamente.')
    for (const row of populated) {
      console.error(`  ${row.table}: ${row.count}`)
    }
    process.exit(1)
  }
}

async function resetSequences(sql: postgres.TransactionSql) {
  const tables = [
    'collections',
    'stickers',
    'albums',
    'album_members',
    'album_stickers',
    'album_events',
    'import_runs',
    'import_audit_items',
  ]

  for (const table of tables) {
    await sql.unsafe(`
      select setval(
        pg_get_serial_sequence('${table}', 'id'),
        coalesce((select max(id) from "${table}"), 1),
        (select max(id) from "${table}") is not null
      )
    `)
  }
}

async function main() {
  console.log(`Origem SQLite: ${SQLITE_PATH}`)
  console.log(`Destino Postgres: ${POSTGRES_URL.replace(/:[^:@/]+@/, ':***@')}`)

  await ensureTargetIsEmpty()

  const oldUsers = all<any>('users')
  const oldSessions = all<any>('sessions')
  const oldCollections = all<any>('collections')
  const oldStickers = all<any>('stickers')
  const oldAlbums = all<any>('albums')
  const oldAlbumMembers = all<any>('album_members')
  const oldAlbumStickers = all<any>('album_stickers')
  const oldAlbumEvents = all<any>('album_events')
  const oldImportRuns = all<any>('import_runs')
  const oldImportAuditItems = all<any>('import_audit_items')

  await pg.begin(async (sql) => {
    if (FORCE) {
      await sql`
        truncate table
          "verification",
          "account",
          "session",
          "album_events",
          "album_members",
          "album_stickers",
          "albums",
          "import_audit_items",
          "import_runs",
          "stickers",
          "collections",
          "user"
        restart identity cascade
      `
    }

    if (oldUsers.length > 0) {
      await sql`
        insert into "user" ${sql(oldUsers.map(user => ({
          id: legacyUserId(user.id),
          name: user.name,
          email: user.email,
          email_verified: false,
          image: null,
          password_hash: user.password_hash,
          created_at: requiredDate(user.created_at),
          updated_at: requiredDate(user.updated_at),
        })), 'id', 'name', 'email', 'email_verified', 'image', 'password_hash', 'created_at', 'updated_at')}
      `

      await sql`
        insert into "account" ${sql(oldUsers.map(user => ({
          id: `legacy_account_${user.id}`,
          account_id: user.email,
          provider_id: 'credential',
          user_id: legacyUserId(user.id),
          password: user.password_hash,
          created_at: requiredDate(user.created_at),
          updated_at: requiredDate(user.updated_at),
        })), 'id', 'account_id', 'provider_id', 'user_id', 'password', 'created_at', 'updated_at')}
      `
    }

    if (oldCollections.length > 0) {
      await sql`
        insert into "collections" ${sql(oldCollections.map(row => ({
          id: row.id,
          name: row.name,
          slug: row.slug,
          description: row.description,
          year: row.year,
          source_name: row.source_name,
          source_url: row.source_url,
          total_stickers: row.total_stickers,
          version: row.version,
          imported_at: date(row.imported_at),
          created_at: requiredDate(row.created_at),
          updated_at: requiredDate(row.updated_at),
        })), 'id', 'name', 'slug', 'description', 'year', 'source_name', 'source_url', 'total_stickers', 'version', 'imported_at', 'created_at', 'updated_at')}
      `
    }

    if (oldStickers.length > 0) {
      await sql`
        insert into "stickers" ${sql(oldStickers.map(row => ({
          id: row.id,
          collection_id: row.collection_id,
          code: row.code,
          title: row.title,
          section: row.section,
          group_name: row.group_name,
          type: row.type,
          team: row.team,
          sort_order: row.sort_order,
          source_section: row.source_section,
          collection_scope: row.collection_scope ?? 'MAIN_ALBUM',
          is_promo: bool(row.is_promo),
          is_foil: bool(row.is_foil),
          is_base_album: bool(row.is_base_album),
          is_enabled: bool(row.is_enabled),
          created_at: requiredDate(row.created_at),
          updated_at: requiredDate(row.updated_at),
        })), 'id', 'collection_id', 'code', 'title', 'section', 'group_name', 'type', 'team', 'sort_order', 'source_section', 'collection_scope', 'is_promo', 'is_foil', 'is_base_album', 'is_enabled', 'created_at', 'updated_at')}
      `
    }

    if (oldAlbums.length > 0) {
      await sql`
        insert into "albums" ${sql(oldAlbums.map(row => ({
          id: row.id,
          collection_id: row.collection_id,
          name: row.name,
          invite_code: row.invite_code,
          is_public: bool(row.is_public),
          created_at: requiredDate(row.created_at),
          updated_at: requiredDate(row.updated_at),
        })), 'id', 'collection_id', 'name', 'invite_code', 'is_public', 'created_at', 'updated_at')}
      `
    }

    if (oldAlbumMembers.length > 0) {
      await sql`
        insert into "album_members" ${sql(oldAlbumMembers.map(row => ({
          id: row.id,
          album_id: row.album_id,
          user_id: legacyUserId(row.user_id),
          role: row.role,
          joined_at: requiredDate(row.joined_at),
        })), 'id', 'album_id', 'user_id', 'role', 'joined_at')}
      `
    }

    if (oldAlbumStickers.length > 0) {
      await sql`
        insert into "album_stickers" ${sql(oldAlbumStickers.map(row => ({
          id: row.id,
          album_id: row.album_id,
          sticker_id: row.sticker_id,
          quantity: row.quantity,
          is_missing: bool(row.is_missing),
          created_at: requiredDate(row.created_at),
          updated_at: requiredDate(row.updated_at),
        })), 'id', 'album_id', 'sticker_id', 'quantity', 'is_missing', 'created_at', 'updated_at')}
      `
    }

    if (oldAlbumEvents.length > 0) {
      await sql`
        insert into "album_events" ${sql(oldAlbumEvents.map(row => ({
          id: row.id,
          album_id: row.album_id,
          user_id: row.user_id == null ? null : legacyUserId(row.user_id),
          type: row.type,
          payload: row.payload,
          created_at: requiredDate(row.created_at),
        })), 'id', 'album_id', 'user_id', 'type', 'payload', 'created_at')}
      `
    }

    if (oldSessions.length > 0) {
      await sql`
        insert into "session" ${sql(oldSessions.map(row => ({
          id: row.id,
          token: row.id,
          user_id: legacyUserId(row.user_id),
          expires_at: requiredDate(row.expires_at),
          ip_address: null,
          user_agent: null,
          created_at: requiredDate(row.created_at),
          updated_at: requiredDate(row.created_at),
        })), 'id', 'token', 'user_id', 'expires_at', 'ip_address', 'user_agent', 'created_at', 'updated_at')}
      `
    }

    if (oldImportRuns.length > 0) {
      await sql`
        insert into "import_runs" ${sql(oldImportRuns.map(row => ({
          id: row.id,
          collection_id: row.collection_id,
          source: row.source,
          total_records: row.total_records,
          processed_records: row.processed_records,
          status: row.status,
          error_message: row.error_message,
          started_at: requiredDate(row.started_at),
          completed_at: date(row.completed_at),
        })), 'id', 'collection_id', 'source', 'total_records', 'processed_records', 'status', 'error_message', 'started_at', 'completed_at')}
      `
    }

    if (oldImportAuditItems.length > 0) {
      await sql`
        insert into "import_audit_items" ${sql(oldImportAuditItems.map(row => ({
          id: row.id,
          import_run_id: row.import_run_id,
          sticker_number: row.sticker_number,
          action: row.action,
          reason: row.reason,
          payload: row.payload,
          created_at: requiredDate(row.created_at),
        })), 'id', 'import_run_id', 'sticker_number', 'action', 'reason', 'payload', 'created_at')}
      `
    }

    await resetSequences(sql)
  })

  console.log('Migracao concluida.')
  console.log(`Usuarios migrados: ${oldUsers.length}`)
  console.log(`Colecoes migradas: ${oldCollections.length}`)
  console.log(`Figurinhas migradas: ${oldStickers.length}`)
  console.log(`Albuns migrados: ${oldAlbums.length}`)
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    sqlite.close()
    await pg.end()
  })
