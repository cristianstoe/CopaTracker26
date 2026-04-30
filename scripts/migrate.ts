import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { closeDb, db } from '../apps/server/src/db/index.js'

const migrationsFolder = './apps/server/migrations'

await migrate(db, { migrationsFolder })
await closeDb()
console.log('Migrations applied successfully')
