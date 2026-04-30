import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { env } from '../lib/env.js'
import * as schema from './schema.js'
import fs from 'fs'
import path from 'path'

const client = new Database(env.DATABASE_URL)

// Enable WAL mode for better concurrency
client.pragma('journal_mode = WAL')

// Set busy timeout to 5000ms
client.pragma('busy_timeout = 5000')

// Enable foreign key constraints
client.pragma('foreign_keys = ON')

export const db = drizzle(client, { schema })

export function closeDb() {
  client.close()
}

/**
 * Cria um backup do banco SQLite copiando o arquivo principal.
 * Em WAL mode, a cópia é consistente para leitura.
 */
export function backupDatabase(destinationPath: string): void {
  // Garantir que o diretório de destino exista
  const dir = path.dirname(destinationPath)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  // Checkpoint passivo para reduzir WAL no backup
  client.prepare('PRAGMA wal_checkpoint(PASSIVE)').run()
  // Copiar arquivo
  fs.copyFileSync(client.name, destinationPath)
}

// Re-export schema for convenience
export * from './schema.js'
