import * as fs from 'fs'
import * as path from 'path'
import { load } from 'cheerio'

// ───────────────────────────────────────────────
// Configuração de filtros
// ───────────────────────────────────────────────

const EXTRA_BASE_ALLOWLIST = new Set<string>([
  // Preencher se algum Extra/Base for MAIN_ALBUM (improvável)
])

const EXTRA_BASE_BLOCKLIST = new Set<string>([
  // Preencher se algum Extra/Base for EXPLICITAMENTE excluído
])

// ───────────────────────────────────────────────
// Tipos
// ───────────────────────────────────────────────

interface RawSticker {
  code: string
  title: string
  section: string
  sourceSection: string
  type: string
  sortOrder: number
}

interface ClassifiedSticker extends RawSticker {
  collectionScope: 'MAIN_ALBUM' | 'OPTIONAL_EXTRA' | 'EXCLUDED' | 'NEEDS_MANUAL_REVIEW'
  reason: string
  isPromo: boolean
  isFoil: boolean
  isBaseAlbum: boolean
}

interface ImportReport {
  totalBruto: number
  totalMainAlbum: number
  totalOptionalExtra: number
  totalExcluded: number
  totalNeedsManualReview: number
  categoriasMainAlbum: string[]
  categoriasOptionalExtra: string[]
  categoriasExcluidas: string[]
  itensSuspeitos: any[]
  itensDescartados: any[]
  itensExtraBase: any[]
  erroFinal?: string
}

interface SeedOutput {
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
  stickers: Array<{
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
  }>
}

// ───────────────────────────────────────────────
// Parser
// ───────────────────────────────────────────────

function parseLastStickerHtml(html: string): RawSticker[] {
  const $ = load(html)
  const stickers: RawSticker[] = []
  let sortOrder = 0

  $('#checklist tbody tr').each((_, row) => {
    const $row = $(row)
    const cells = $row.find('td')
    if (cells.length < 4) return

    const code = $(cells[0]).text().trim().toUpperCase()
    const title = $(cells[1]).text().trim()
    const section = $(cells[2]).text().trim()
    const type = $(cells[3]).text().trim()

    if (!code || !title) return
    if (code.length < 1 || code.length > 15) return

    sortOrder++
    stickers.push({
      code,
      title,
      section,
      sourceSection: section,
      type,
      sortOrder,
    })
  })

  return stickers
}

// ───────────────────────────────────────────────
// Classificação
// ───────────────────────────────────────────────

function classifyStickers(raw: RawSticker[]): {
  mainAlbum: ClassifiedSticker[]
  optionalExtra: ClassifiedSticker[]
  excluded: ClassifiedSticker[]
  needsReview: ClassifiedSticker[]
} {
  const mainAlbum: ClassifiedSticker[] = []
  const optionalExtra: ClassifiedSticker[] = []
  const excluded: ClassifiedSticker[] = []
  const needsReview: ClassifiedSticker[] = []

  for (const sticker of raw) {
    const type = sticker.type

    // Base sticker (type = "-") → MAIN_ALBUM
    if (type === '-') {
      mainAlbum.push({
        ...sticker,
        collectionScope: 'MAIN_ALBUM',
        reason: 'Base sticker do album principal',
        isPromo: false,
        isFoil: false,
        isBaseAlbum: true,
      })
      continue
    }

    // Foil sticker → MAIN_ALBUM
    if (type === 'foil') {
      mainAlbum.push({
        ...sticker,
        collectionScope: 'MAIN_ALBUM',
        reason: 'Foil do album principal',
        isPromo: false,
        isFoil: true,
        isBaseAlbum: true,
      })
      continue
    }

    // Coca Cola / Latin America → OPTIONAL_EXTRA
    if (type === 'Coca Cola / Latin America') {
      optionalExtra.push({
        ...sticker,
        collectionScope: 'OPTIONAL_EXTRA',
        reason: 'Coca-Cola Latin America (pagina promocional opcional)',
        isPromo: true,
        isFoil: false,
        isBaseAlbum: false,
      })
      continue
    }

    // Outras Coca-Cola regionais → EXCLUDED
    if (type.startsWith('Coca Cola')) {
      excluded.push({
        ...sticker,
        collectionScope: 'EXCLUDED',
        reason: 'Coca-Cola regional fora do escopo',
        isPromo: false,
        isFoil: false,
        isBaseAlbum: false,
      })
      continue
    }

    // Extra / Base → validação via allowlist/blocklist
    if (type === 'Extra / Base') {
      if (EXTRA_BASE_ALLOWLIST.has(sticker.code)) {
        mainAlbum.push({
          ...sticker,
          collectionScope: 'MAIN_ALBUM',
          reason: 'Extra/Base aprovado via allowlist',
          isPromo: false,
          isFoil: false,
          isBaseAlbum: true,
        })
      } else if (EXTRA_BASE_BLOCKLIST.has(sticker.code)) {
        excluded.push({
          ...sticker,
          collectionScope: 'EXCLUDED',
          reason: 'Extra/Base bloqueado via blocklist',
          isPromo: false,
          isFoil: false,
          isBaseAlbum: false,
        })
      } else {
        // Padrão: Extra/Base → OPTIONAL_EXTRA (rastreável como extra)
        optionalExtra.push({
          ...sticker,
          collectionScope: 'OPTIONAL_EXTRA',
          reason: 'Extra/Base classificado como extra opcional',
          isPromo: false,
          isFoil: false,
          isBaseAlbum: false,
        })
      }
      continue
    }

    // Tipo não reconhecido → NEEDS_MANUAL_REVIEW
    needsReview.push({
      ...sticker,
      collectionScope: 'NEEDS_MANUAL_REVIEW',
      reason: `Tipo nao reconhecido: "${type}"`,
      isPromo: false,
      isFoil: false,
      isBaseAlbum: false,
    })
  }

  return { mainAlbum, optionalExtra, excluded, needsReview }
}

// ───────────────────────────────────────────────
// Main
// ───────────────────────────────────────────────

function main() {
  const args = process.argv.slice(2)
  const inputArg = args.find(a => a.startsWith('--input='))
  const outputArg = args.find(a => a.startsWith('--output='))
  const reportArg = args.find(a => a.startsWith('--report='))

  if (!inputArg) {
    console.error('Uso: npx tsx scripts/import-laststicker.ts --input=laststicker.html [--output=seeds/copa2026-v1.json] [--report=import-report.json]')
    process.exit(1)
  }

  const inputPath = inputArg.split('=')[1]
  const outputPath = outputArg ? outputArg.split('=')[1] : 'seeds/copa2026-v1.json'
  const reportPath = reportArg ? reportArg.split('=')[1] : null

  if (!fs.existsSync(inputPath)) {
    console.error(`Arquivo nao encontrado: ${inputPath}`)
    process.exit(1)
  }

  console.log(`Lendo ${inputPath}...`)
  const html = fs.readFileSync(inputPath, 'utf-8')

  console.log('Parseando HTML...')
  const raw = parseLastStickerHtml(html)
  console.log(`Total bruto de itens encontrados: ${raw.length}`)

  if (raw.length === 0) {
    console.error('Nenhuma figurinha encontrada no HTML. Verifique a estrutura do arquivo.')
    process.exit(1)
  }

  console.log('Classificando itens...')
  const { mainAlbum, optionalExtra, excluded, needsReview } = classifyStickers(raw)

  const categoriasMainAlbum = Array.from(new Set(mainAlbum.map(s => s.sourceSection)))
  const categoriasOptionalExtra = Array.from(new Set(optionalExtra.map(s => s.sourceSection)))
  const categoriasExcluidas = Array.from(new Set(excluded.map(s => s.sourceSection)))
  const itensSuspeitos = raw.filter(s => !s.code || !s.title)

  const report: ImportReport = {
    totalBruto: raw.length,
    totalMainAlbum: mainAlbum.length,
    totalOptionalExtra: optionalExtra.length,
    totalExcluded: excluded.length,
    totalNeedsManualReview: needsReview.length,
    categoriasMainAlbum,
    categoriasOptionalExtra,
    categoriasExcluidas,
    itensSuspeitos,
    itensDescartados: excluded.map(s => ({ code: s.code, title: s.title, sourceSection: s.sourceSection, reason: s.reason })),
    itensExtraBase: [...mainAlbum, ...optionalExtra, ...excluded, ...needsReview]
      .filter(s => s.type === 'Extra / Base')
      .map(s => ({ code: s.code, title: s.title, collectionScope: s.collectionScope, reason: s.reason })),
  }

  console.log(`\n--- Resumo ---`)
  console.log(`Total bruto: ${report.totalBruto}`)
  console.log(`MAIN_ALBUM: ${mainAlbum.length}`)
  console.log(`OPTIONAL_EXTRA: ${optionalExtra.length}`)
  console.log(`EXCLUDED: ${excluded.length}`)
  console.log(`NEEDS_MANUAL_REVIEW: ${needsReview.length}`)
  console.log(`Categorias MAIN_ALBUM: ${categoriasMainAlbum.join(', ') || '(nenhuma)'}`)
  console.log(`Categorias OPTIONAL_EXTRA: ${categoriasOptionalExtra.join(', ') || '(nenhuma)'}`)
  console.log(`Categorias EXCLUIDAS: ${categoriasExcluidas.join(', ') || '(nenhuma)'}`)

  // Falha se houver items que precisam de revisao manual
  if (needsReview.length > 0) {
    report.erroFinal = `${needsReview.length} item(s) com tipo nao reconhecido precisam de revisao manual.`
    console.error(`\nERRO: ${report.erroFinal}`)
    console.error('\nItens pendentes:')
    needsReview.forEach(s => console.error(`  - ${s.code}: ${s.title} [${s.sourceSection}] — ${s.reason}`))

    if (reportPath) {
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
      console.error(`\nRelatorio salvo em: ${reportPath}`)
    }
    process.exit(1)
  }

  // Falha se MAIN_ALBUM for diferente de 980.
  if (mainAlbum.length !== 980) {
    report.erroFinal = `Esperado 980 figurinhas em MAIN_ALBUM, obtido ${mainAlbum.length}. Divergencia de ${mainAlbum.length - 980} item(s).`
    console.error(`\nERRO: ${report.erroFinal}`)

    if (reportPath) {
      fs.writeFileSync(reportPath, JSON.stringify(report, null, 2))
      console.error(`Relatorio salvo em: ${reportPath}`)
    }
    process.exit(1)
  }

  // Sucesso — gerar seed JSON
  const now = new Date().toISOString()
  const allIncluded = [...mainAlbum, ...optionalExtra]

  const seed: SeedOutput = {
    meta: {
      source: 'LastSticker',
      sourceUrl: 'https://www.laststicker.com/cards/panini_world_cup_2026/',
      version: `v1-${now.slice(0, 10)}`,
      importedAt: now,
      totalMainAlbum: mainAlbum.length,
      totalOptionalExtra: optionalExtra.length,
    },
    collection: {
      name: 'Copa do Mundo 2026',
      year: 2026,
      sourceName: 'LastSticker',
      sourceUrl: 'https://www.laststicker.com/cards/panini_world_cup_2026/',
      version: `v1-${now.slice(0, 10)}`,
    },
    stickers: allIncluded.map(s => {
      const normalized = normalizeStickerForSeed(s)
      return {
        code: normalized.code,
        title: s.title,
        section: normalized.section,
        groupName: normalized.groupName,
        type: normalized.type,
        team: normalized.team,
        sortOrder: s.sortOrder,
        sourceSection: normalized.sourceSection,
        collectionScope: s.collectionScope,
        isPromo: s.isPromo,
        isFoil: s.isFoil,
        isBaseAlbum: s.isBaseAlbum,
        isEnabled: true,
      }
    }),
  }

  // Garantir diretorio seeds/
  const seedsDir = path.dirname(outputPath)
  if (!fs.existsSync(seedsDir)) {
    fs.mkdirSync(seedsDir, { recursive: true })
  }

  fs.writeFileSync(outputPath, JSON.stringify(seed, null, 2))
  console.log(`\nSeed validada gerada: ${outputPath}`)
  console.log(`MAIN_ALBUM: ${seed.meta.totalMainAlbum}`)
  console.log(`OPTIONAL_EXTRA: ${seed.meta.totalOptionalExtra}`)
  console.log(`Total na seed: ${seed.stickers.length}`)
  console.log('Importacao concluida com sucesso.')
}

function normalizeStickerForSeed(sticker: ClassifiedSticker) {
  if (sticker.type === 'Coca Cola / Latin America') {
    return {
      code: sticker.code.replace(/^CC-LAM/, 'CC'),
      section: 'Coca-Cola',
      groupName: 'Coca-Cola',
      type: 'player',
      team: sticker.section || null,
      sourceSection: 'Coca-Cola',
    }
  }

  if (sticker.type === 'Extra / Base') {
    return {
      code: sticker.code,
      section: 'Extras raras',
      groupName: 'Extras raras',
      type: 'extra',
      team: sticker.section || null,
      sourceSection: 'Extra / Base',
    }
  }

  if (sticker.code.startsWith('FWC')) {
    return {
      code: sticker.code,
      section: 'FIFA World Cup 2026',
      groupName: 'FIFA World Cup 2026',
      type: inferType(sticker.code, sticker.title),
      team: 'FIFA World Cup 2026',
      sourceSection: sticker.sourceSection,
    }
  }

  return {
    code: sticker.code,
    section: sticker.section,
    groupName: sticker.section || null,
    type: inferType(sticker.code, sticker.title),
    team: sticker.section || null,
    sourceSection: sticker.sourceSection,
  }
}

function inferType(code: string, title: string): string {
  const lowerTitle = title.toLowerCase()
  if (lowerTitle.includes('emblem') || lowerTitle.includes('logo')) return 'logo'
  if (lowerTitle.includes('team photo')) return 'team'
  if (code.startsWith('FWC')) return 'special'
  if (code.match(/^[A-Z]{2}$/)) return 'extra' // 2-letter codes like MC, MS
  return 'player'
}

main()
