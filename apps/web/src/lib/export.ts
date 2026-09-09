/* ───────────────────────────────────────────
   Helpers: bandeiras Unicode, emojis por tipo
   ─────────────────────────────────────────── */

function isoToFlagEmoji(iso: string): string {
  if (!iso || iso.length !== 2) return ''
  const codePoints = iso
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0))
  return String.fromCodePoint(...codePoints)
}

const prefixToIso: Record<string, string> = {
  ALG: 'dz', ARG: 'ar', AUS: 'au', AUT: 'at', BEL: 'be',
  BIH: 'ba', BRA: 'br', CAN: 'ca', CIV: 'ci', COD: 'cd',
  COL: 'co', CPV: 'cv', CRO: 'hr', CZE: 'cz', ECU: 'ec',
  EGY: 'eg', ENG: 'gb', ESP: 'es', FRA: 'fr', GER: 'de',
  GHA: 'gh', HAI: 'ht', IRN: 'ir', IRQ: 'iq', JOR: 'jo',
  JPN: 'jp', KOR: 'kr', KSA: 'sa', MAR: 'ma', MEX: 'mx',
  NED: 'nl', NOR: 'no', NZL: 'nz', PAN: 'pa', PAR: 'py',
  POR: 'pt', QAT: 'qa', RSA: 'za', SCO: 'gb', SEN: 'sn',
  SUI: 'ch', SWE: 'se', SWI: 'ch', TUN: 'tn', TUR: 'tr',
  URU: 'uy', USA: 'us', UZB: 'uz', POL: 'pl',
}

function getIsoFromCode(code: string): string {
  if (!code) return ''
  const upper = code.toUpperCase()
  // 3-letter prefix
  const p3 = prefixToIso[upper.slice(0, 3)]
  if (p3) return p3
  // 2-letter prefix
  return prefixToIso[upper.slice(0, 2)] || ''
}

function getFlagEmojiFromCode(code: string): string {
  const iso = getIsoFromCode(code)
  if (iso) return isoToFlagEmoji(iso)
  // FWC / specials
  if (code.toUpperCase().startsWith('FWC')) return '🏆'
  if (code.toUpperCase().startsWith('CC')) return '🥤'
  return ''
}

function getTypeEmoji(type: string, isPromo: boolean): string {
  if (isPromo) return '🥤'
  switch (type.toLowerCase()) {
    case 'logo': return '🛡️'
    case 'team': return '📋'
    case 'player': return '⚽'
    case 'special': return '🏆'
    default: return '•'
  }
}

function getTypeLabel(type: string): string {
  switch (type.toLowerCase()) {
    case 'logo': return 'Escudo'
    case 'team': return 'Time'
    case 'player': return 'Jogador'
    case 'special': return 'Especial'
    default: return type
  }
}

function getCategoryFromSticker(s: { code: string; section: string; type: string; isPromo: boolean }): 'teams' | 'specials' | 'coca' {
  const code = s.code.toUpperCase()
  const section = s.section.toUpperCase()
  const type = s.type.toUpperCase()
  if (code.startsWith('CC') || section.includes('COCA') || s.isPromo) return 'coca'
  if (code.startsWith('FWC') || section.includes('FWC') || type === 'SPECIAL') return 'specials'
  return 'teams'
}

/* ───────────────────────────────────────────
   Tipos
   ─────────────────────────────────────────── */

export type CopyMode = 'formatted' | 'compact' | 'csv'

export interface MissingSticker {
  code: string
  title: string
  section: string
  type: string
  isPromo: boolean
  sortOrder: number
}

export interface MissingGroup {
  group: string
  flagEmoji: string
  items: MissingSticker[]
}

/* ───────────────────────────────────────────
   Agrupar stickers
   ─────────────────────────────────────────── */

export function groupMissingStickers(stickers: MissingSticker[]): MissingGroup[] {
  const map = new Map<string, MissingSticker[]>()
  for (const s of stickers) {
    const key = s.section || 'Outros'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(s)
  }
  // Ordenar cada grupo por sortOrder
  for (const [, arr] of map) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder)
  }
  // Ordenar grupos alfabeticamente
  const entries = Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]))
  return entries.map(([group, items]) => ({
    group,
    flagEmoji: getFlagEmojiFromCode(items[0].code),
    items,
  }))
}

/* ───────────────────────────────────────────
   Formatação FORMATADA (com todas as 10 sugestões)
   ─────────────────────────────────────────── */

export function formatMissingListFormatted(
  albumName: string,
  userName: string,
  stickers: MissingSticker[],
): string {
  if (stickers.length === 0) {
    return `👤 ${userName} — ${albumName}\n📋 FALTANTES\n━━━━━━━━━━━━━━\n(nenhuma)`
  }

  const groups = groupMissingStickers(stickers)

  // Resumo por categoria
  const coca = stickers.filter((s) => getCategoryFromSticker(s) === 'coca').length
  const specials = stickers.filter((s) => getCategoryFromSticker(s) === 'specials').length
  const teams = stickers.filter((s) => getCategoryFromSticker(s) === 'teams').length

  const lines: string[] = []

  // Cabeçalho personalizado
  lines.push(`👤 ${userName} — ${albumName}`)
  lines.push('📋 FALTANTES')
  lines.push('━━━━━━━━━━━━━━')
  lines.push(`Total: ${stickers.length} figurinhas`)
  if (teams > 0) lines.push(`Seleções: ${teams}`)
  if (specials > 0) lines.push(`Especiais: ${specials}`)
  if (coca > 0) lines.push(`Coca-Cola: ${coca}`)
  lines.push('')

  // Grupos
  groups.forEach((g, gi) => {
    const flag = g.flagEmoji || '🏷️'
    lines.push(`${flag} ${g.group} (${g.items.length} faltante${g.items.length !== 1 ? 's' : ''})`)

    g.items.forEach((s) => {
      const emoji = getTypeEmoji(s.type, s.isPromo)
      lines.push(`  ${emoji} *${s.code}* - ${s.title}`)
    })

    // Separador visual entre grupos (exceto no último)
    if (gi < groups.length - 1) {
      lines.push('')
      lines.push('━━━━━━━━━━━━━━')
      lines.push('')
    }
  })

  return lines.join('\n')
}

/* ───────────────────────────────────────────
   Formatação COMPACTA (uma linha)
   ─────────────────────────────────────────── */

export function formatMissingListCompact(
  albumName: string,
  userName: string,
  stickers: MissingSticker[],
): string {
  if (stickers.length === 0) {
    return `👤 ${userName} — ${albumName} | FALTANTES: (nenhuma)`
  }

  const groups = groupMissingStickers(stickers)
  const groupStrings = groups.map((g) => {
    const codes = g.items.map((s) => s.code).join(', ')
    return `${g.group}: ${codes}`
  })

  return `👤 ${userName} — ${albumName} | FALTANTES (${stickers.length}):\n${groupStrings.join(' | ')}`
}

/* ───────────────────────────────────────────
   Formatação CSV
   ─────────────────────────────────────────── */

export function formatMissingListCsv(stickers: MissingSticker[]): string {
  if (stickers.length === 0) return 'Seção,Código,Título,Tipo\n'

  const lines = ['Seção,Código,Título,Tipo']
  const groups = groupMissingStickers(stickers)
  groups.forEach((g) => {
    g.items.forEach((s) => {
      const section = `"${g.group}"`
      const code = `"${s.code}"`
      const title = `"${s.title}"`
      const type = `"${getTypeLabel(s.type)}"`
      lines.push(`${section},${code},${title},${type}`)
    })
  })
  return lines.join('\n')
}

/* ───────────────────────────────────────────
   Dispatcher principal
   ─────────────────────────────────────────── */

export function formatMissingList(
  albumName: string,
  userName: string,
  stickers: MissingSticker[],
  mode: CopyMode = 'formatted',
): string {
  switch (mode) {
    case 'compact':
      return formatMissingListCompact(albumName, userName, stickers)
    case 'csv':
      return formatMissingListCsv(stickers)
    case 'formatted':
    default:
      return formatMissingListFormatted(albumName, userName, stickers)
  }
}

/* ───────────────────────────────────────────
   Lista de repetidas (mantido compatível)
   ─────────────────────────────────────────── */

export function formatDuplicateList(stickers: Array<{ code: string; title: string; quantity: number }>): string {
  if (stickers.length === 0) {
    return 'Repetidas para troca:\n(nenhuma)'
  }
  const lines = stickers.map((s) => {
    const dupCount = s.quantity - 1
    return `${s.code} x${dupCount} - ${s.title}`
  })
  return `Repetidas para troca:\n${lines.join('\n')}`
}

/* ───────────────────────────────────────────
   Clipboard
   ─────────────────────────────────────────── */

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
    // Fallback
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    document.body.appendChild(textarea)
    textarea.select()
    const success = document.execCommand('copy')
    document.body.removeChild(textarea)
    return success
  } catch {
    return false
  }
}
