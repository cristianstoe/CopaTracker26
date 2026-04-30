import 'dotenv/config'

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DATABASE_URL: process.env.DATABASE_URL || './data/album.sqlite',
  SESSION_SECRET: process.env.SESSION_SECRET || '',
}

export function validateEnv() {
  const required = ['DATABASE_URL', 'SESSION_SECRET']
  const missing = required.filter((key) => !env[key as keyof typeof env])
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`)
  }
}
