import { backupDatabase, closeDb } from '../apps/server/src/db/index.js'
import { env } from '../apps/server/src/lib/env.js'
import path from 'path'

async function main() {
  const now = new Date()
  const timestamp = now.toISOString().replace(/[:T]/g, '-').split('.')[0]
  const filename = `copatracker26-${timestamp}.dump`
  const destination = path.join(env.BACKUP_DIR, filename)

  console.log(`Criando backup PostgreSQL em ${destination}...`)
  await backupDatabase(destination)
  await closeDb()
  console.log(`Backup salvo em: ${destination}`)
}

main().catch(async (err) => {
  await closeDb().catch(() => undefined)
  console.error(err)
  process.exit(1)
})
