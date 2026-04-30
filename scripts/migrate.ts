import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { db } from '../apps/server/src/db/index.js'

const migrationsFolder = './apps/server/migrations'

migrate(db, { migrationsFolder })
console.log('Migrations applied successfully')
