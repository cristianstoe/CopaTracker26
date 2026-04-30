import { asc, count, eq } from 'drizzle-orm'
import { closeDb, db } from '../apps/server/src/db/index.js'
import * as schema from '../apps/server/src/db/schema.js'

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
  const prefixA = a.replace(/\d+$/, '')
  const prefixB = b.replace(/\d+$/, '')

  if (prefixA !== prefixB) {
    return prefixA.localeCompare(prefixB)
  }

  return extractNumber(a) - extractNumber(b)
}

function getStickerOrder(s: typeof schema.stickers.$inferSelect): string {
  const secPriority = sectionOrder[s.section] || 3

  if (s.section === 'FIFA World Cup 2026') {
    return `1-${String(extractNumber(s.code)).padStart(4, '0')}`
  }

  if (s.section === 'Host Countries and Cities') {
    return `2-${String(extractNumber(s.code)).padStart(4, '0')}`
  }

  if (s.section === 'FIFA World Cup History') {
    return `4-${String(extractNumber(s.code)).padStart(4, '0')}`
  }

  if (s.section === 'We Are Panini') {
    return `5-${s.code}`
  }

  return `${secPriority}-${s.section}`
}

async function main() {
  console.log('Lendo stickers do banco...')
  const allStickers = await db.select().from(schema.stickers).orderBy(asc(schema.stickers.sortOrder))

  const mainAlbum = allStickers.filter(s => s.collectionScope === 'MAIN_ALBUM')
  const optionalExtra = allStickers.filter(s => s.collectionScope === 'OPTIONAL_EXTRA')

  console.log(`Total: ${allStickers.length}`)
  console.log(`MAIN_ALBUM: ${mainAlbum.length}`)
  console.log(`OPTIONAL_EXTRA: ${optionalExtra.length}`)

  const sortedMain = [...mainAlbum].sort((a, b) => {
    const orderA = getStickerOrder(a)
    const orderB = getStickerOrder(b)

    if (orderA !== orderB) {
      return orderA.localeCompare(orderB)
    }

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

  console.log('\nAtualizando sort_order no banco...')

  let updated = 0
  for (const [i, s] of sortedMain.entries()) {
    const newOrder = i + 1
    if (s.sortOrder !== newOrder) {
      await db.update(schema.stickers).set({ sortOrder: newOrder, updatedAt: new Date() }).where(eq(schema.stickers.id, s.id))
      updated++
    }
  }

  const sortedOptional = [...optionalExtra].sort((a, b) => {
    return `${a.section}-${a.code}`.localeCompare(`${b.section}-${b.code}`)
  })

  for (const [i, s] of sortedOptional.entries()) {
    const newOrder = sortedMain.length + i + 1
    if (s.sortOrder !== newOrder) {
      await db.update(schema.stickers).set({ sortOrder: newOrder, updatedAt: new Date() }).where(eq(schema.stickers.id, s.id))
      updated++
    }
  }

  console.log(`\n${updated} stickers atualizados.`)

  const [verify] = await db.select({ count: count() }).from(schema.stickers).where(eq(schema.stickers.collectionScope, 'MAIN_ALBUM'))
  console.log(`\nVerificacao: ${verify?.count} stickers MAIN_ALBUM no banco`)
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await closeDb()
  })
