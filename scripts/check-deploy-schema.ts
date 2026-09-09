import postgres from 'postgres'

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl?.startsWith('postgres')) {
  console.error('DATABASE_URL is not a PostgreSQL connection string.')
  process.exit(1)
}

const sql = postgres(databaseUrl, {
  max: 1,
  ssl: process.env.DATABASE_SSL === 'true' || databaseUrl.includes('sslmode=require')
    ? 'require'
    : undefined,
})

const requiredColumns: Record<string, string[]> = {
  user: [
    'id',
    'email',
    'plan_status',
    'plan_expires_at',
    'subscription_id',
  ],
  albums: [
    'id',
    'is_limited',
  ],
  plans: [
    'id',
    'slug',
    'name',
    'price_cents',
    'interval',
    'features',
    'mp_plan_id',
    'is_active',
  ],
  subscriptions: [
    'id',
    'user_id',
    'plan_id',
    'mp_preapproval_id',
    'mp_plan_id',
    'status',
    'current_period_start',
    'current_period_end',
    'paid_at',
    'cancelled_at',
  ],
  payments: [
    'id',
    'user_id',
    'subscription_id',
    'plan_id',
    'mp_payment_id',
    'mp_order_id',
    'mp_preapproval_id',
    'mp_external_reference',
    'idempotency_key',
    'amount_cents',
    'currency',
    'status',
    'payment_method',
    'payment_method_id',
    'installments',
    'raw_mp_response',
    'processed_at',
    'paid_at',
  ],
}

async function main() {
  const rows = await sql<{ table_name: string; column_name: string }[]>`
    select table_name, column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name in ${sql(Object.keys(requiredColumns))}
  `

  const existing = new Set(rows.map((row) => `${row.table_name}.${row.column_name}`))
  const missing = Object.entries(requiredColumns).flatMap(([tableName, columns]) =>
    columns
      .filter((columnName) => !existing.has(`${tableName}.${columnName}`))
      .map((columnName) => `${tableName}.${columnName}`)
  )

  if (missing.length > 0) {
    throw new Error(`Database schema check failed. Missing: ${missing.join(', ')}`)
  }

  console.log('Database schema check passed.')
}

let exitCode = 0

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    exitCode = 1
  })
  .finally(async () => {
    await sql.end({ timeout: 5 })
    process.exit(exitCode)
  })
