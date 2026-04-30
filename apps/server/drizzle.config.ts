import 'dotenv/config'
import { defineConfig } from 'drizzle-kit'

const databaseUrl = process.env.DATABASE_URL?.startsWith('postgres')
  ? process.env.DATABASE_URL
  : 'postgres://copatracker26:copatracker26@127.0.0.1:5433/copatracker26'

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url: databaseUrl,
    ssl: process.env.DATABASE_SSL === 'true' || databaseUrl.includes('sslmode=require'),
  },
})
