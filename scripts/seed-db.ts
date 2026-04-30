import * as fs from 'fs'
import { count, eq } from 'drizzle-orm'
import { closeDb, db } from '../apps/server/src/db/index.js'
import * as schema from '../apps/server/src/db/schema.js'

const SEED_PATH = process.argv.find(a => a.startsWith('--seed='))?.split('=')[1] || 'seeds/copa2026-real.json'
const FORCE = process.argv.includes('--force')

interface SeedSticker {
  code: string
  title: string
  section: string
  groupName: string | null
  type: string
  team: string | null
  sortOrder: number
  sourceSection: string
  collectionScope: string
  isPromo: boolean
  isFoil: boolean
  isBaseAlbum: boolean
  isEnabled: boolean
}

interface SeedFile {
  meta: {
    source: string
    sourceUrl: string
    version: string
    importedAt: string
    totalMainAlbum: number
    totalOptionalExtra: number
  }
  collection: {
    name: string
    year: number
    sourceName: string
    sourceUrl: string
    version: string
  }
  stickers: SeedSticker[]
}

async function main() {
  if (!fs.existsSync(SEED_PATH)) {
    console.error(`Seed nao encontrada: ${SEED_PATH}`)
    console.error('Execute primeiro: npx tsx scripts/import-laststicker.ts --input=docs/laststicker.html --output=seeds/copa2026-real.json')
    process.exit(1)
  }

  console.log(`Lendo seed: ${SEED_PATH}`)
  const seed: SeedFile = JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'))

  const mainAlbumCount = seed.stickers.filter(s => s.collectionScope === 'MAIN_ALBUM').length
  if (mainAlbumCount !== 980) {
    console.error(`Seed invalida: MAIN_ALBUM contem ${mainAlbumCount} figurinhas, esperado 980.`)
    process.exit(1)
  }

  const existingCollections = await db.select().from(schema.collections)
  if (existingCollections.length > 0) {
    if (FORCE) {
      console.log(`Colecao existente encontrada: "${existingCollections[0].name}" (id=${existingCollections[0].id})`)
      console.log('Modo --force: removendo stickers e colecao existentes...')
      await db.delete(schema.stickers).where(eq(schema.stickers.collectionId, existingCollections[0].id))
      await db.delete(schema.collections).where(eq(schema.collections.id, existingCollections[0].id))
      console.log('Dados antigos removidos.')
    } else {
      console.log(`Colecao existente encontrada: "${existingCollections[0].name}" (id=${existingCollections[0].id})`)
      console.log('Para re-seed, execute com --force ou use um banco limpo.')
      return
    }
  }

  console.log('Inserindo colecao...')
  const [collection] = await db.insert(schema.collections).values({
    name: seed.collection.name,
    slug: 'copa-2026',
    year: seed.collection.year,
    sourceName: seed.collection.sourceName,
    sourceUrl: seed.collection.sourceUrl,
    totalStickers: 980,
    version: seed.meta.version,
    importedAt: new Date(seed.meta.importedAt),
  }).returning()

  console.log(`Colecao criada: id=${collection.id}`)

  console.log(`Inserindo ${seed.stickers.length} figurinhas...`)
  const batchSize = 100
  for (let i = 0; i < seed.stickers.length; i += batchSize) {
    const batch = seed.stickers.slice(i, i + batchSize)
    await db.insert(schema.stickers).values(
      batch.map(s => ({
        collectionId: collection.id,
        code: s.code,
        title: s.title,
        section: s.section,
        groupName: s.groupName,
        type: s.type,
        team: s.team,
        sortOrder: s.sortOrder,
        sourceSection: s.sourceSection,
        collectionScope: s.collectionScope as 'MAIN_ALBUM' | 'OPTIONAL_EXTRA' | 'EXCLUDED' | 'NEEDS_MANUAL_REVIEW',
        isPromo: s.isPromo,
        isFoil: s.isFoil,
        isBaseAlbum: s.isBaseAlbum,
        isEnabled: s.isEnabled,
      }))
    )
    process.stdout.write(`\r  ${Math.min(i + batchSize, seed.stickers.length)}/${seed.stickers.length}`)
  }
  console.log('\nDone.')

  const [mainResult] = await db.select({ count: count() }).from(schema.stickers).where(eq(schema.stickers.collectionScope, 'MAIN_ALBUM'))
  const [optionalResult] = await db.select({ count: count() }).from(schema.stickers).where(eq(schema.stickers.collectionScope, 'OPTIONAL_EXTRA'))
  const [totalResult] = await db.select({ count: count() }).from(schema.stickers)

  console.log(`\nVerificacao:`)
  console.log(`  MAIN_ALBUM: ${mainResult?.count ?? 0}`)
  console.log(`  OPTIONAL_EXTRA: ${optionalResult?.count ?? 0}`)
  console.log(`  Total: ${totalResult?.count ?? 0}`)
}

main()
  .catch(err => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(async () => {
    await closeDb()
  })
