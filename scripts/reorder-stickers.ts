import Database from 'better-sqlite3'
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { eq, asc } from 'drizzle-orm'
import * as schema from '../apps/server/src/db/schema.js'

const DB_PATH = process.env.DATABASE_URL || 'apps/server/data/album.sqlite'

const client = new Database(DB_PATH)
client.pragma('journal_mode = WAL')
client.pragma('foreign_keys = ON')
const db = drizzle(client, { schema })

console.log('Lendo stickers do banco...')
const allStickers = db.select().from(schema.stickers).orderBy(asc(schema.stickers.sortOrder)).all()

const mainAlbum = allStickers.filter(s => s.collectionScope === 'MAIN_ALBUM')
const optionalExtra = allStickers.filter(s => s.collectionScope === 'OPTIONAL_EXTRA')

console.log(`Total: ${allStickers.length}`)
console.log(`MAIN_ALBUM: ${mainAlbum.length}`)
console.log(`OPTIONAL_EXTRA: ${optionalExtra.length}`)

// Define a ordem correta do album Panini 2026
// 1. FIFA World Cup 2026 (introducao)
// 2. Host Countries and Cities
// 3. Selecoes em ordem alfabetica
// 4. FIFA World Cup History (cronologica)
// 5. We Are Panini

const sectionOrder: Record<string, number> = {
  'FIFA World Cup 2026': 1,
  'Host Countries and Cities': 2,
  'FIFA World Cup History': 4,
  'We Are Panini': 5,
}

function extractNumber(code: string): number {
  const match = code.match(/\d+/)
  return match ? parseInt(match[0], 10) : 0
}

function compareCodes(a: string, b: string): number {
  // Extract prefix (letters)
  const prefixA = a.replace(/\d+$/, '')
  const prefixB = b.replace(/\d+$/, '')
  
  if (prefixA !== prefixB) {
    return prefixA.localeCompare(prefixB)
  }
  
  // Same prefix, compare numbers numerically
  return extractNumber(a) - extractNumber(b)
}

function getStickerOrder(s: typeof schema.stickers.$inferSelect): string {
  const secPriority = sectionOrder[s.section] || 3 // selecoes = 3
  
  if (s.section === 'FIFA World Cup 2026') {
    // FWC1, FWC2, FWC3, FWC4, FWC5
    return `1-${String(extractNumber(s.code)).padStart(4, '0')}`
  }
  
  if (s.section === 'Host Countries and Cities') {
    // FWC6, FWC7, FWC8
    return `2-${String(extractNumber(s.code)).padStart(4, '0')}`
  }
  
  if (s.section === 'FIFA World Cup History') {
    // Ordem cronologica: FWC9 a FWC19
    return `4-${String(extractNumber(s.code)).padStart(4, '0')}`
  }
  
  if (s.section === 'We Are Panini') {
    return `5-${s.code}`
  }
  
  // Selecoes: ordem alfabetica por secao, depois por codigo numerico
  return `3-${s.section}`
}

// Ordenar main album
const sortedMain = [...mainAlbum].sort((a, b) => {
  const orderA = getStickerOrder(a)
  const orderB = getStickerOrder(b)
  
  if (orderA !== orderB) {
    return orderA.localeCompare(orderB)
  }
  
  // Mesma secao, ordenar por codigo numericamente
  return compareCodes(a.code, b.code)
})

console.log('\nNova ordem das primeiras 20 MAIN_ALBUM:')
sortedMain.slice(0, 20).forEach((s, i) => {
  console.log(`${i + 1}. [${s.code}] ${s.title} (${s.section})`)
})

console.log('\nNova ordem das ultimas 10 MAIN_ALBUM:')
sortedMain.slice(-10).forEach((s, i) => {
  console.log(`${sortedMain.length - 9 + i}. [${s.code}] ${s.title} (${s.section})`)
})

// Atualizar sort_order no banco
console.log('\nAtualizando sort_order no banco...')

const updateStmt = client.prepare('UPDATE stickers SET sort_order = ? WHERE id = ?')

let updated = 0
sortedMain.forEach((s, i) => {
  const newOrder = i + 1
  if (s.sortOrder !== newOrder) {
    updateStmt.run(newOrder, s.id)
    updated++
  }
})

// Optional extra continua depois do main album
const sortedOptional = [...optionalExtra].sort((a, b) => {
  return `${a.section}-${a.code}`.localeCompare(`${b.section}-${b.code}`)
})

sortedOptional.forEach((s, i) => {
  const newOrder = sortedMain.length + i + 1
  if (s.sortOrder !== newOrder) {
    updateStmt.run(newOrder, s.id)
    updated++
  }
})

console.log(`\n${updated} stickers atualizados.`)

// Verificar
const verify = db.select({ count: schema.count() }).from(schema.stickers).where(eq(schema.stickers.collectionScope, 'MAIN_ALBUM')).get()
console.log(`\nVerificacao: ${verify?.count} stickers MAIN_ALBUM no banco`)

client.close()
console.log('Done!')
