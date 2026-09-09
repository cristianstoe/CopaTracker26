import { readFile } from 'node:fs/promises'
import path from 'node:path'
import postgres from 'postgres'

const databaseUrl = process.env.DATABASE_URL?.startsWith('postgres')
  ? process.env.DATABASE_URL
  : 'postgres://copatracker26:copatracker26@127.0.0.1:5433/copatracker26'

if (!databaseUrl.startsWith('postgres')) {
  throw new Error('DATABASE_URL must be set to a PostgreSQL URL before running this repair.')
}

const sql = postgres(databaseUrl, {
  max: 1,
  ssl: process.env.DATABASE_SSL === 'true' || databaseUrl.includes('sslmode=require') ? 'require' : false,
})

async function main() {
  const migrationPath = path.join(process.cwd(), 'apps/server/migrations/0003_repair_payment_schema.sql')
  const migrationSql = await readFile(migrationPath, 'utf8')

  try {
    console.log('Applying payment schema repair SQL...')
    await sql.unsafe(migrationSql)

    const userColumns = await sql<{ column_name: string }[]>`
      select column_name
      from information_schema.columns
      where table_schema = 'public'
        and table_name = 'user'
        and column_name in ('plan_status', 'plan_expires_at', 'subscription_id')
      order by column_name
    `

    const found = new Set(userColumns.map(row => row.column_name))
    const required = ['plan_status', 'plan_expires_at', 'subscription_id']
    const missing = required.filter(column => !found.has(column))

    if (missing.length > 0) {
      throw new Error(`Payment schema repair finished but user table is still missing: ${missing.join(', ')}`)
    }

    console.log(`Payment schema repair verified: ${required.join(', ')}`)
  } finally {
    await sql.end({ timeout: 5 })
  }
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
