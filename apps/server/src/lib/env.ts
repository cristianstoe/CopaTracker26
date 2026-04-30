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
}

export function validateEnv() {
  const required = ['DATABASE_URL', 'SESSION_SECRET']
  const missing = required.filter((key) => !env[key as keyof typeof env])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}
