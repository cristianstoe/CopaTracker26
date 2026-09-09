import { config } from 'dotenv'

config()
config({ path: 'apps/server/.env', override: false })

const defaultDatabaseUrl = 'postgres://copatracker26:copatracker26@127.0.0.1:5433/copatracker26'
const configuredDatabaseUrl = process.env.DATABASE_URL?.startsWith('postgres')
  ? process.env.DATABASE_URL
  : defaultDatabaseUrl

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: configuredDatabaseUrl,
  DATABASE_SSL: process.env.DATABASE_SSL === 'true',
  DATABASE_POOL_SIZE: Number(process.env.DATABASE_POOL_SIZE) || 10,
  BACKUP_DIR: process.env.BACKUP_DIR || './data/backups',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
  BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET || '',
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || '',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || '',
  MP_PUBLIC_KEY: process.env.MP_PUBLIC_KEY || '',
  MP_ACCESS_TOKEN: process.env.MP_ACCESS_TOKEN || '',
  MP_WEBHOOK_SECRET: process.env.MP_WEBHOOK_SECRET || '',
  MP_PLAN_MONTHLY_ID: process.env.MP_PLAN_MONTHLY_ID || '',
  MP_BACK_URL: process.env.MP_BACK_URL || '',
  MP_TEST_PAYER_EMAIL: process.env.MP_TEST_PAYER_EMAIL || '',
  ADMIN_EMAILS: (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim()).filter(Boolean),
}

export function validateEnv() {
  const required = ['DATABASE_URL', 'SESSION_SECRET']
  if (env.NODE_ENV === 'production') {
    required.push('BETTER_AUTH_SECRET', 'BETTER_AUTH_URL', 'CLIENT_ORIGIN')
  }
  const missing = required.filter((key) => !env[key as keyof typeof env])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }

  const hasGoogleClientId = Boolean(env.GOOGLE_CLIENT_ID)
  const hasGoogleClientSecret = Boolean(env.GOOGLE_CLIENT_SECRET)
  if (hasGoogleClientId !== hasGoogleClientSecret) {
    throw new Error('GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be configured together')
  }
}
