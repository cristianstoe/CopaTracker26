import { backupDatabase } from '../apps/server/src/db/index.js'
import { env } from '../apps/server/src/lib/env.js'
import path from 'path'

function main() {
  const dbPath = env.DATABASE_URL
  const dbDir = path.dirname(dbPath)
  const backupDir = path.join(dbDir, 'backups')

  const now = new Date()
  const timestamp = now.toISOString().replace(/[:T]/g, '-').split('.')[0]
  const filename = `album-${timestamp}.sqlite`
  const destination = path.join(backupDir, filename)

  console.log(`Criando backup de ${dbPath}...`)
  backupDatabase(destination)
  console.log(`Backup salvo em: ${destination}`)
}

main()
