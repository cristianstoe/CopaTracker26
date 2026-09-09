import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { getApiErrorMessage } from '../lib/api'
import { getFlagSrc } from '../lib/flags'
import { filterAlbumStickers, useAlbumStickers, type AlbumSticker } from '../lib/album-store'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import Toast from '../components/ui/toast'
import { ChecklistSkeleton } from '../components/skeletons'
import { haptic } from '../lib/haptic'
import UserMenu from '../components/ui/user-menu'

/* Clear icon */
function ClearIcon({ className }: { className?: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

/* ─── Stitch tokens ─── */
const C = {
  bgPage:       '#050505',
  primary:      '#4edea3',
  primaryContainer: '#10b981',
  onPrimary:    '#003824',
  secondary:    '#ffb95f',
  secondaryContainer: '#ee9800',
  onSecondary:  '#2a1700',
  info:         '#3b82f6',
  onSurfaceVar: '#bbcabf',
  onBackground: '#e5e2e1',
  surfaceHigh:  '#2a2a2a',
  inputBg:      '#101010',
  chipBg:       '#101010',
  border:       '#252525',
  textDim:      '#525252',
  textMuted:    '#a3a3a3',
} as const

type Sticker = AlbumSticker

/* Extract number from code: BRA01 → "01", FWC1 → "01", C1 → "C1" */
function extractNumber(code: string): string {
  const match = code.match(/(\d+)$/)
  if (!match) return code
  const num = parseInt(match[1], 10)
  return num.toString().padStart(2, '0')
}

/* Label mapping */
function getLabel(type: string): string {
  switch (type) {
    case 'logo': return 'ESCUDO'
    case 'team': return 'TIME'
    case 'player': return 'JOGADOR'
    default: return type.toUpperCase()
  }
}

/* Group stickers by selection */
function groupBySelection(stickers: Sticker[]) {
  const map = new Map<string, Sticker[]>()
  for (const s of stickers) {
    const key = s.groupName || s.section || 'Outros'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(s)
  }
  for (const [, arr] of map) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder)
  }
  return Array.from(map.entries()).map(([group, items]) => ({
    group,
    flagSrc: getFlagSrc(items[0].code),
    items,
    total: items.length,
    owned: items.filter((s) => s.quantity > 0).length,
  }))
}

/* Lock / Unlock icons */
function LockIcon({ locked, className }: { locked: boolean; className?: string }) {
  return locked ? (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  ) : (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 9.9-1" />
    </svg>
  )
}

/* Card component */
function AlbumCard({
  sticker,
  onTap,
  onLongPress,
  onDecrement,
  locked,
}: {
  sticker: Sticker
  onTap: () => void
  onLongPress: () => void
  onDecrement: () => void
  locked: boolean
}) {
  const { code, type, quantity, isPromo } = sticker
  const isMissing = quantity === 0
  const isDuplicate = quantity >= 2
  const isExtra = isPromo || type === 'extra'

  const number = extractNumber(code)
  const label = getLabel(type)

  /* Long press handling */
  const timerRef = useRef<number | null>(null)
  const isLongPress = useRef(false)

  const handleTouchStart = () => {
    if (locked) return
    isLongPress.current = false
    timerRef.current = window.setTimeout(() => {
      isLongPress.current = true
      onLongPress()
    }, 500)
  }

  const handleTouchEnd = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!locked && !isLongPress.current) {
      onTap()
    }
  }

  const handleMouseDown = () => {
    if (locked) return
    isLongPress.current = false
    timerRef.current = window.setTimeout(() => {
      isLongPress.current = true
      onLongPress()
    }, 500)
  }

  const handleMouseUp = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!locked && !isLongPress.current) {
      onTap()
    }
  }

  /* Determine card style */
  let borderColor: string = C.border
  let bgColor: string = C.chipBg
  let textColor: string = C.textDim
  let labelColor: string = '#252525'
  let borderWidth: string = '1px'

  if (isExtra && !isMissing) {
    borderColor = C.info
    bgColor = 'rgba(59, 130, 246, 0.10)'
    textColor = '#60a5fa'
    labelColor = 'rgba(96, 165, 250, 0.60)'
    borderWidth = '2px'
  } else if (!isMissing) {
    borderColor = C.primary
    bgColor = 'rgba(78, 222, 163, 0.05)'
    textColor = C.primary
    labelColor = 'rgba(78, 222, 163, 0.60)'
    borderWidth = '2px'
  }

  return (
    <div
      className="album-sticker-card relative aspect-square rounded-lg flex flex-col items-center justify-center select-none transition-transform active:scale-95 cursor-pointer"
      style={{
        backgroundColor: bgColor,
        border: `${borderWidth} solid ${borderColor}`,
      }}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Extra badge */}
      {isExtra && !isMissing && (
        <span
          className="absolute -top-0.5 -left-0.5 px-1 py-px rounded-sm text-[7px] font-bold uppercase tracking-wider z-20"
          style={{ backgroundColor: '#2563eb', color: '#fff' }}
        >
          EXTRA
        </span>
      )}

      {/* Duplicate badge (clickable to decrement) */}
      {isDuplicate && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDecrement()
          }}
          className="absolute -top-1.5 -right-1.5 z-20 px-1.5 py-px rounded-full text-[9px] font-bold uppercase border-2 transition-transform active:scale-90"
          style={{
            backgroundColor: C.secondaryContainer,
            color: C.onSecondary,
            borderColor: C.bgPage,
          }}
        >
          x{quantity}
        </button>
      )}

      {/* Check icon (clickable to remove when qtd=1) */}
      {!isMissing && !isDuplicate && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onDecrement()
          }}
          className="absolute top-1 right-1 z-10 transition-transform active:scale-75"
          style={{ color: C.primary }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
          </svg>
        </button>
      )}

      {/* Number */}
      <span
        className="text-xl font-bold leading-none"
        style={{ fontFamily: "'Space Grotesk', sans-serif", color: textColor }}
      >
        {number}
      </span>

      {/* Label */}
      <span
        className="text-[8px] font-bold uppercase tracking-wider mt-1"
        style={{ color: labelColor }}
      >
        {label}
      </span>
    </div>
  )
}

type FilterKey = 'all' | 'owned' | 'missing' | 'duplicate'

const filters: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'owned', label: 'Coladas' },
  { key: 'missing', label: 'Faltando' },
  { key: 'duplicate', label: 'Repetidas' },
]

/* ═══════════════════════════════════════════════════
   Accordion Filter — Grupos da Copa 2026
   ═══════════════════════════════════════════════════ */

interface TeamCard {
  code: string   /* 3-letter prefix, e.g. "BRA" */
  name: string   /* Display name */
  flagIso: string
}

interface AccordionSection {
  id: string
  label: string
  items: TeamCard[]
  gridCols: 3 | 4
}

const groupOrder = 'ABCDEFGHIJKL'.split('')

const groupToTeams: Record<string, TeamCard[]> = {
  A: [
    { code: 'MEX', name: 'México', flagIso: 'mx' },
    { code: 'RSA', name: 'África do Sul', flagIso: 'za' },
    { code: 'KOR', name: 'Coreia do Sul', flagIso: 'kr' },
    { code: 'CZE', name: 'Rep. Tcheca', flagIso: 'cz' },
  ],
  B: [
    { code: 'CAN', name: 'Canadá', flagIso: 'ca' },
    { code: 'BIH', name: 'Bósnia', flagIso: 'ba' },
    { code: 'QAT', name: 'Catar', flagIso: 'qa' },
    { code: 'SUI', name: 'Suíça', flagIso: 'ch' },
  ],
  C: [
    { code: 'BRA', name: 'Brasil', flagIso: 'br' },
    { code: 'MAR', name: 'Marrocos', flagIso: 'ma' },
    { code: 'HAI', name: 'Haiti', flagIso: 'ht' },
    { code: 'SCO', name: 'Escócia', flagIso: 'gb-sct' },
  ],
  D: [
    { code: 'USA', name: 'EUA', flagIso: 'us' },
    { code: 'PAR', name: 'Paraguai', flagIso: 'py' },
    { code: 'AUS', name: 'Austrália', flagIso: 'au' },
    { code: 'TUR', name: 'Turquia', flagIso: 'tr' },
  ],
  E: [
    { code: 'GER', name: 'Alemanha', flagIso: 'de' },
    { code: 'CUW', name: 'Curaçao', flagIso: 'cw' },
    { code: 'CIV', name: 'Costa do Marfim', flagIso: 'ci' },
    { code: 'ECU', name: 'Equador', flagIso: 'ec' },
  ],
  F: [
    { code: 'NED', name: 'Holanda', flagIso: 'nl' },
    { code: 'JPN', name: 'Japão', flagIso: 'jp' },
    { code: 'SWE', name: 'Suécia', flagIso: 'se' },
    { code: 'TUN', name: 'Tunísia', flagIso: 'tn' },
  ],
  G: [
    { code: 'BEL', name: 'Bélgica', flagIso: 'be' },
    { code: 'EGY', name: 'Egito', flagIso: 'eg' },
    { code: 'IRN', name: 'Irã', flagIso: 'ir' },
    { code: 'NZL', name: 'Nova Zelândia', flagIso: 'nz' },
  ],
  H: [
    { code: 'ESP', name: 'Espanha', flagIso: 'es' },
    { code: 'CPV', name: 'Cabo Verde', flagIso: 'cv' },
    { code: 'KSA', name: 'Arábia Saudita', flagIso: 'sa' },
    { code: 'URU', name: 'Uruguai', flagIso: 'uy' },
  ],
  I: [
    { code: 'FRA', name: 'França', flagIso: 'fr' },
    { code: 'SEN', name: 'Senegal', flagIso: 'sn' },
    { code: 'IRQ', name: 'Iraque', flagIso: 'iq' },
    { code: 'NOR', name: 'Noruega', flagIso: 'no' },
  ],
  J: [
    { code: 'ARG', name: 'Argentina', flagIso: 'ar' },
    { code: 'ALG', name: 'Argélia', flagIso: 'dz' },
    { code: 'AUT', name: 'Áustria', flagIso: 'at' },
    { code: 'JOR', name: 'Jordânia', flagIso: 'jo' },
  ],
  K: [
    { code: 'POR', name: 'Portugal', flagIso: 'pt' },
    { code: 'COD', name: 'Congo DR', flagIso: 'cd' },
    { code: 'UZB', name: 'Uzbequistão', flagIso: 'uz' },
    { code: 'COL', name: 'Colômbia', flagIso: 'co' },
  ],
  L: [
    { code: 'ENG', name: 'Inglaterra', flagIso: 'gb-eng' },
    { code: 'CRO', name: 'Croácia', flagIso: 'hr' },
    { code: 'GHA', name: 'Gana', flagIso: 'gh' },
    { code: 'PAN', name: 'Panamá', flagIso: 'pa' },
  ],
}

const specialsSection: AccordionSection = {
  id: 'specials',
  label: 'ESPECIAIS',
  gridCols: 3,
  items: [
    { code: 'FWC', name: 'Base FWC', flagIso: '' },
    { code: 'CC', name: 'Coca-Cola', flagIso: '' },
    { code: 'EXT', name: 'Extras raras', flagIso: '' },
  ],
}

function buildAccordionSections(): AccordionSection[] {
  const sections: AccordionSection[] = []
  for (const letter of groupOrder) {
    const teams = groupToTeams[letter]
    if (teams) {
      sections.push({
        id: `group-${letter}`,
        label: `GRUPO ${letter}`,
        gridCols: 4,
        items: teams,
      })
    }
  }
  return sections
}

function getTeamCode(code: string) {
  return code.match(/^[A-Z]{2,3}/)?.[0] ?? ''
}

function getFilterKey(item: TeamCard) {
  if (item.code === 'FWC') return 'special:fwc'
  if (item.code === 'CC') return 'special:coca'
  if (item.code === 'EXT') return 'special:extra'
  return `team:${item.code}`
}

/* Chevron icon */
function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
        transition: 'transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
      }}
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const {
    stickers: allStickers,
    stats,
    loading,
    pendingIds,
    increment,
    decrement,
  } = useAlbumStickers(albumId)

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)
  const [toast, setToast] = useState('')
  const [isLocked, setIsLocked] = useState(false)
  const [accordionOpen, setAccordionOpen] = useState(false)
  const [selectedFilters, setSelectedFilters] = useState<Set<string>>(new Set())
  const firstResultRef = useRef<HTMLElement>(null)
  const accordionSections = useMemo(() => buildAccordionSections(), [])
  const selectedTeamCodes = useMemo(() => {
    const codes = new Set<string>()
    for (const key of selectedFilters) {
      if (key.startsWith('team:')) codes.add(key.slice(5))
    }
    return codes
  }, [selectedFilters])

  const selectedFilterSummary = useMemo(() => {
    if (selectedFilters.size === 0) return 'Todas as figurinhas'
    if (selectedFilters.size === 1) {
      const [key] = Array.from(selectedFilters)
      if (key === 'special:fwc') return 'FWC e 00'
      if (key === 'special:coca') return 'Coca-Cola'
      if (key === 'special:extra') return 'Extras raras'
      if (key.startsWith('team:')) return key.slice(5)
    }
    return `${selectedFilters.size} filtros ativos`
  }, [selectedFilters])

  /* Scroll to first result when search changes — debounced so typing "BRA" doesn't jump mid-input */
  useEffect(() => {
    if (!deferredSearch.trim() || deferredSearch.trim().length < 3) return
    const timer = window.setTimeout(() => {
      firstResultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 700)
    return () => window.clearTimeout(timer)
  }, [deferredSearch])

  useEffect(() => {
    if (!selectedSticker) return
    const updated = allStickers.find((sticker) => sticker.id === selectedSticker.id)
    if (updated) setSelectedSticker(updated)
  }, [allStickers, selectedSticker])

  /* Filter */
  const filtered = useMemo(() => {
    let result = filterAlbumStickers(allStickers, deferredSearch)
    if (activeFilter === 'owned') result = result.filter((s) => s.quantity > 0)
    if (activeFilter === 'missing') result = result.filter((s) => s.quantity === 0)
    if (activeFilter === 'duplicate') result = result.filter((s) => s.quantity >= 2)

    if (selectedFilters.size > 0) {
      result = result.filter((s) => {
        const teamCode = getTeamCode(s.code)
        if (selectedTeamCodes.has(teamCode)) return true
        if (selectedFilters.has('special:fwc') && (s.code === '00' || s.code.startsWith('FWC') || s.section === 'FIFA World Cup 2026' || s.section === 'We Are Panini')) return true
        if (selectedFilters.has('special:coca') && (s.section === 'Coca-Cola' || /^CC\d+$/i.test(s.code))) return true
        if (selectedFilters.has('special:extra') && s.section === 'Extras raras') return true
        return false
      })
    }

    return result
  }, [allStickers, deferredSearch, activeFilter, selectedFilters, selectedTeamCodes])

  /* Group */
  const grouped = useMemo(() => groupBySelection(filtered), [filtered])

  /* Increment */
  const handleIncrement = async (stickerId: number) => {
    if (pendingIds.has(stickerId)) return
    try {
      await increment(stickerId)
      haptic('light')
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      setToast(getApiErrorMessage(err, 'Erro ao adicionar figurinha'))
      setTimeout(() => setToast(''), 2000)
    }
  }

  /* Decrement */
  const handleDecrement = async (stickerId: number) => {
    if (pendingIds.has(stickerId)) return
    try {
      await decrement(stickerId)
      haptic('light')
    } catch (err) {
      console.error('Erro ao decrementar:', err)
      setToast('Erro ao remover figurinha')
      setTimeout(() => setToast(''), 2000)
    }
  }

  if (!user) {
    return (
      <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
        <div className="max-w-md mx-auto px-4 pt-5 pb-5">
          <ChecklistSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
      <div className="max-w-md mx-auto px-4 pt-5 pb-5 space-y-5">
        {loading && allStickers.length === 0 ? (
          <ChecklistSkeleton />
        ) : (
          <>
            {/* ═════ Header ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="flex items-center justify-between"
            >
              <h1
                className="text-lg font-semibold tracking-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground }}
              >
                Copa<span style={{ color: C.primary }}>Tracker26</span>
              </h1>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate(`/albums/${albumId}/members`)}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                  style={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.border}`, color: C.onSurfaceVar }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                  </svg>
                </button>
                <UserMenu
                  name={user.name}
                  image={user.image}
                  isAdmin={user.isAdmin}
                  onLogout={() => logout().then(() => navigate('/login'))}
                  avatarClassName="w-8 h-8 text-[10px] font-bold"
                  avatarStyle={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.border}`, color: C.onSurfaceVar }}
                />
              </div>
            </motion.div>

            {/* ═════ Título + Progresso ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.05 }}
            >
              <h2
                className="text-[32px] font-bold leading-tight"
                style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground, letterSpacing: '-0.02em' }}
              >
                Álbum
              </h2>
              <p className="text-sm mt-1" style={{ color: C.textDim }}>
                {stats.totalMain} figurinhas principais
              </p>
            </motion.div>

            {/* ═════ Sticky Search + Filters ═════ */}
            <div
              className="sticky top-0 z-30 -mx-4 px-4 py-3 space-y-3"
              style={{ backgroundColor: C.bgPage }}
            >
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.1 }}
                className="relative w-full"
              >
                <svg
                  width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  className="absolute left-3.5 top-1/2 -translate-y-1/2"
                  style={{ color: C.onSurfaceVar }}
                >
                  <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar figurinha ou seleção..."
                  className="w-full rounded-xl py-3 pl-12 pr-10 text-sm outline-none transition-colors placeholder:text-[#525252]"
                  style={{
                    backgroundColor: C.inputBg,
                    border: `1px solid ${C.border}`,
                    color: C.onBackground,
                    fontFamily: "'Be Vietnam Pro', sans-serif",
                  }}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full transition-colors"
                    style={{ color: C.onSurfaceVar }}
                    aria-label="Limpar busca"
                  >
                    <ClearIcon />
                  </button>
                )}
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.12 }}
                className="flex gap-2 overflow-x-auto pb-0.5 scrollbar-hide"
              >
                {filters.map((f) => {
                  const isActive = activeFilter === f.key
                  return (
                    <button
                      key={f.key}
                      onClick={() => setActiveFilter(f.key)}
                      className="shrink-0 px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-[0.1em] whitespace-nowrap transition-all"
                      style={{
                        backgroundColor: isActive ? C.primary : C.inputBg,
                        color: isActive ? C.onPrimary : C.onSurfaceVar,
                        border: `1px solid ${isActive ? C.primary : C.border}`,
                      }}
                    >
                      {f.label}
                    </button>
                  )
                })}
              </motion.div>
            </div>

            {/* ═════ Group Filter ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.14 }}
              className="relative"
            >
              <button
                onClick={() => setAccordionOpen((prev) => !prev)}
                className="w-full flex items-center justify-between rounded-2xl px-3.5 py-3 transition-colors active:scale-[0.99]"
                style={{
                  backgroundColor: accordionOpen ? C.surfaceHigh : C.inputBg,
                  border: `1px solid ${C.border}`,
                  boxShadow: accordionOpen ? 'inset 0 1px 0 rgba(255,255,255,0.04)' : 'none',
                }}
                aria-expanded={accordionOpen}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{ backgroundColor: C.chipBg, border: `1px solid ${C.border}`, color: C.onSurfaceVar }}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                    </svg>
                  </span>
                  <span className="min-w-0 text-left">
                    <span className="block text-[13px] font-bold leading-tight" style={{ color: C.onBackground }}>
                      Grupos e extras
                    </span>
                    <span className="block truncate text-[11px] leading-tight" style={{ color: C.textMuted }}>
                      {selectedFilterSummary}
                    </span>
                  </span>
                  {selectedFilters.size > 0 && (
                    <span
                      className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                      style={{
                        backgroundColor: C.primaryContainer,
                        color: C.onPrimary,
                      }}
                    >
                      {selectedFilters.size}
                    </span>
                  )}
                </div>
                <div style={{ color: C.onSurfaceVar }}>
                  <ChevronIcon open={accordionOpen} />
                </div>
              </button>

              <AnimatePresence initial={false}>
              {accordionOpen && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <div
                    className="mt-2 overflow-hidden rounded-2xl"
                    style={{
                      backgroundColor: C.inputBg,
                      border: `1px solid ${C.border}`,
                      boxShadow: '0 18px 44px rgba(0,0,0,0.26), inset 0 1px 0 rgba(255,255,255,0.04)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3 border-b px-3 py-2.5" style={{ borderColor: C.border }}>
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: C.textMuted }}>
                        Selecionar
                      </span>
                      {selectedFilters.size > 0 && (
                        <button
                          onClick={() => setSelectedFilters(new Set())}
                          className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors active:scale-[0.98]"
                          style={{ backgroundColor: C.chipBg, color: C.onSurfaceVar, border: `1px solid ${C.border}` }}
                        >
                          Limpar {selectedFilters.size}
                        </button>
                      )}
                    </div>

                    <div className="max-h-[340px] overflow-y-auto overscroll-contain p-3">
                      <div className="grid grid-cols-3 gap-2">
                        {specialsSection.items.map((item) => {
                          const filterKey = getFilterKey(item)
                          const isActive = selectedFilters.has(filterKey)
                          return (
                            <motion.button
                              key={item.code}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => {
                                setSelectedFilters((prev) => {
                                  const next = new Set(prev)
                                  if (next.has(filterKey)) next.delete(filterKey)
                                  else next.add(filterKey)
                                  return next
                                })
                              }}
                              className="min-h-[58px] rounded-xl px-2.5 py-2 text-left transition-colors"
                              style={{
                                backgroundColor: isActive ? 'rgba(78, 222, 163, 0.13)' : C.chipBg,
                                border: `1px solid ${isActive ? C.primary : C.border}`,
                              }}
                            >
                              <span className="block text-[13px] font-bold leading-tight" style={{ color: isActive ? C.primary : C.onBackground }}>
                                {item.code}
                              </span>
                              <span className="mt-0.5 block truncate text-[10px] leading-tight" style={{ color: C.textMuted }}>
                                {item.name}
                              </span>
                            </motion.button>
                          )
                        })}
                      </div>

                      <div className="mt-4 space-y-3">
                        {accordionSections.map((section) => {
                          const teamKeys = section.items.map(getFilterKey)
                          const selectedInSection = teamKeys.filter((key) => selectedFilters.has(key)).length
                          const isSectionActive = selectedInSection === teamKeys.length
                          return (
                            <div key={section.id} className="rounded-2xl p-2.5" style={{ backgroundColor: C.chipBg, border: `1px solid ${C.border}` }}>
                              <button
                                onClick={() => {
                                  setSelectedFilters((prev) => {
                                    const next = new Set(prev)
                                    if (isSectionActive) teamKeys.forEach((key) => next.delete(key))
                                    else teamKeys.forEach((key) => next.add(key))
                                    return next
                                  })
                                }}
                                className="mb-2 flex w-full items-center justify-between rounded-xl px-2 py-1.5 text-left transition-colors active:scale-[0.99]"
                                style={{ backgroundColor: isSectionActive ? 'rgba(78, 222, 163, 0.10)' : 'transparent' }}
                              >
                                <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: isSectionActive ? C.primary : C.textMuted }}>
                                  {section.label}
                                </span>
                                <span className="text-[10px] font-bold" style={{ color: selectedInSection > 0 ? C.primary : C.textDim }}>
                                  {selectedInSection}/{teamKeys.length}
                                </span>
                              </button>

                              <div className="grid grid-cols-2 gap-1.5">
                                {section.items.map((item) => {
                                  const filterKey = getFilterKey(item)
                                  const isActive = selectedFilters.has(filterKey)
                                  return (
                                    <motion.button
                                      key={item.code}
                                      whileTap={{ scale: 0.97 }}
                                      onClick={() => {
                                        setSelectedFilters((prev) => {
                                          const next = new Set(prev)
                                          if (next.has(filterKey)) next.delete(filterKey)
                                          else next.add(filterKey)
                                          return next
                                        })
                                      }}
                                      className="flex h-10 items-center gap-2 rounded-xl px-2 text-left transition-colors"
                                      style={{
                                        backgroundColor: isActive ? 'rgba(78, 222, 163, 0.13)' : C.inputBg,
                                        border: `1px solid ${isActive ? C.primary : C.border}`,
                                      }}
                                    >
                                      {item.flagIso ? (
                                        <img src={`/flags/${item.flagIso}.svg`} alt="" className="h-4 w-4 shrink-0 rounded-full object-cover" draggable={false} />
                                      ) : (
                                        <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: C.surfaceHigh }} />
                                      )}
                                      <span className="min-w-0 flex-1">
                                        <span className="block text-[11px] font-bold leading-tight" style={{ color: isActive ? C.primary : C.onSurfaceVar }}>
                                          {item.code}
                                        </span>
                                        <span className="block truncate text-[9px] leading-tight" style={{ color: C.textMuted }}>
                                          {item.name}
                                        </span>
                                      </span>
                                    </motion.button>
                                  )
                                })}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </motion.div>

            {/* ═════ Grid por Seleção ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.15 }}
              className="flex flex-col gap-6"
            >
              {grouped.length === 0 ? (
                <div className="text-center py-12">
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4"
                    style={{ backgroundColor: 'rgba(78, 222, 163, 0.12)', border: `1px solid rgba(78, 222, 163, 0.2)` }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.primary }}>
                      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold" style={{ color: C.onSurfaceVar }}>
                    Nenhuma figurinha encontrada
                  </p>
                </div>
              ) : (
                grouped.map((g, gi) => (
                  <motion.section
                    key={g.group}
                    ref={gi === 0 ? firstResultRef : undefined}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(gi, 6) * 0.03 }}
                    className="album-group-section flex flex-col gap-2"
                    style={gi === 0 ? { scrollMarginTop: '120px' } : undefined}
                  >
                    {/* Group header */}
                    <div className="flex items-center gap-2 sticky top-0 py-2 z-10" style={{ backgroundColor: C.bgPage }}>
                      {g.flagSrc ? (
                        <img src={g.flagSrc} alt="" className="w-6 h-4 rounded-sm object-cover" draggable={false} />
                      ) : (
                        <div className="w-6 h-4 rounded-sm" style={{ backgroundColor: C.surfaceHigh }} />
                      )}
                      <h3
                        className="text-base font-semibold uppercase tracking-wider"
                        style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onSurfaceVar }}
                      >
                        {g.group}
                      </h3>
                      <span className="text-[10px] font-bold uppercase tracking-wider ml-auto" style={{ color: C.textDim }}>
                        {g.owned} / {g.total}
                      </span>
                    </div>

                    {/* Grid 4 cols */}
                    <div className="grid grid-cols-4 gap-2">
                      {g.items.map((sticker) => (
                        <AlbumCard
                          key={sticker.id}
                          sticker={sticker}
                          onTap={() => handleIncrement(sticker.id)}
                          onLongPress={() => setSelectedSticker(sticker)}
                          onDecrement={() => handleDecrement(sticker.id)}
                          locked={isLocked}
                        />
                      ))}
                    </div>
                  </motion.section>
                ))
              )}
            </motion.div>
          </>
        )}
      </div>

      {/* FAB — Lock/Unlock interactions */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsLocked((prev) => !prev)}
        className="fixed bottom-24 right-4 z-40 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-colors"
        style={{
          backgroundColor: isLocked ? 'rgba(239, 68, 68, 0.9)' : 'rgba(16, 185, 129, 0.9)',
          color: '#fff',
          backdropFilter: 'blur(8px)',
        }}
        title={isLocked ? 'Desbloquear cliques' : 'Bloquear cliques'}
        aria-label={isLocked ? 'Desbloquear cliques' : 'Bloquear cliques'}
      >
        <LockIcon locked={isLocked} />
      </motion.button>

      {/* Toast */}
      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />

      {/* Modal */}
      <StickerDetailModal
        sticker={selectedSticker}
        onClose={() => setSelectedSticker(null)}
        onIncrement={() => selectedSticker && handleIncrement(selectedSticker.id)}
        onDecrement={() => selectedSticker && handleDecrement(selectedSticker.id)}
        isUpdating={selectedSticker ? pendingIds.has(selectedSticker.id) : false}
      />
    </div>
  )
}
