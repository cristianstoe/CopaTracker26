import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { stickerApi } from '../lib/api'
import { getFlagSrc } from '../lib/flags'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import Toast from '../components/ui/toast'
import { ChecklistSkeleton } from '../components/skeletons'
import { haptic } from '../lib/haptic'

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

interface Sticker {
  id: number
  code: string
  title: string
  section: string
  groupName: string | null
  type: string
  team: string | null
  sortOrder: number
  isPromo: boolean
  isFoil: boolean
  isBaseAlbum: boolean
  collectionScope: string
  quantity: number
  isMissing: boolean
}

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

/* Card component */
function AlbumCard({
  sticker,
  onTap,
  onLongPress,
  onDecrement,
}: {
  sticker: Sticker
  onTap: () => void
  onLongPress: () => void
  onDecrement: () => void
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
    if (!isLongPress.current) {
      onTap()
    }
  }

  const handleMouseDown = () => {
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
    if (!isLongPress.current) {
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
      className="relative aspect-square rounded-lg flex flex-col items-center justify-center select-none transition-transform active:scale-95 cursor-pointer"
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

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [allStickers, setAllStickers] = useState<Sticker[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [updating, setUpdating] = useState<Set<number>>(new Set())
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)
  const [toast, setToast] = useState('')

  const fetchStickers = useCallback(async () => {
    if (!albumId || isNaN(albumId)) return
    setLoading(true)
    try {
      const params: any = { status: 'all' }
      if (search.trim()) params.search = search.trim()
      const res = await stickerApi.list(albumId, params)
      setAllStickers(res.stickers || [])
    } catch (err) {
      console.error('Erro ao carregar álbum:', err)
    } finally {
      setLoading(false)
    }
  }, [albumId, search])

  useEffect(() => {
    if (!user) return
    fetchStickers()
  }, [user, fetchStickers])

  /* Stats */
  const stats = useMemo(() => {
    const total = allStickers.length
    const owned = allStickers.filter((s) => s.quantity > 0).length
    const missing = allStickers.filter((s) => s.quantity === 0).length
    const duplicates = allStickers.filter((s) => s.quantity >= 2).length
    const percent = total > 0 ? (owned / total) * 100 : 0
    return { total, owned, missing, duplicates, percent }
  }, [allStickers])

  /* Filter */
  const filtered = useMemo(() => {
    if (activeFilter === 'all') return allStickers
    if (activeFilter === 'owned') return allStickers.filter((s) => s.quantity > 0)
    if (activeFilter === 'missing') return allStickers.filter((s) => s.quantity === 0)
    if (activeFilter === 'duplicate') return allStickers.filter((s) => s.quantity >= 2)
    return allStickers
  }, [allStickers, activeFilter])

  /* Group */
  const grouped = useMemo(() => groupBySelection(filtered), [filtered])

  /* Increment */
  const handleIncrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    let previousSticker: Sticker | null = null
    setUpdating((prev) => new Set(prev).add(stickerId))
    setAllStickers((prev) =>
      prev.map((s) => {
        if (s.id !== stickerId) return s
        previousSticker = s
        return { ...s, quantity: s.quantity + 1, isMissing: false }
      })
    )
    try {
      const res = await stickerApi.increment(albumId, stickerId)
      haptic('light')
      const updated = { ...previousSticker!, quantity: res.quantity, isMissing: res.quantity === 0 }
      setAllStickers((prev) =>
        prev.map((s) =>
          s.id === stickerId ? updated : s
        )
      )
      setSelectedSticker((prev) => prev?.id === stickerId ? updated : prev)
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      if (previousSticker) {
        setAllStickers((prev) => prev.map((s) => (s.id === stickerId ? previousSticker! : s)))
      }
      setToast('Erro ao adicionar figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  /* Decrement */
  const handleDecrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    let previousSticker: Sticker | null = null
    setUpdating((prev) => new Set(prev).add(stickerId))
    setAllStickers((prev) =>
      prev.map((s) => {
        if (s.id !== stickerId) return s
        previousSticker = s
        const quantity = Math.max(0, s.quantity - 1)
        return { ...s, quantity, isMissing: quantity === 0 }
      })
    )
    try {
      const res = await stickerApi.decrement(albumId, stickerId)
      haptic('light')
      const updated = { ...previousSticker!, quantity: res.quantity, isMissing: res.quantity === 0 }
      setAllStickers((prev) =>
        prev.map((s) =>
          s.id === stickerId ? updated : s
        )
      )
      setSelectedSticker((prev) => prev?.id === stickerId ? updated : prev)
    } catch (err) {
      console.error('Erro ao decrementar:', err)
      if (previousSticker) {
        setAllStickers((prev) => prev.map((s) => (s.id === stickerId ? previousSticker! : s)))
      }
      setToast('Erro ao remover figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  const userInitials = user?.name?.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() || '?'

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
        {loading ? (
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
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.border}`, color: C.onSurfaceVar }}
                >
                  {userInitials}
                </div>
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
                {stats.total} figurinhas principais
              </p>
            </motion.div>

            {/* Progress Card */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.08 }}
              className="rounded-xl p-4"
              style={{ backgroundColor: C.inputBg, border: `1px solid ${C.border}` }}
            >
              <div className="flex justify-between items-end mb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: C.textDim }}>COMPLETO</span>
                  <div
                    className="text-xl font-bold leading-none mt-1"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.primary }}
                  >
                    {stats.percent.toFixed(1).replace('.', ',')}%
                  </div>
                </div>
                <div className="text-right text-sm" style={{ color: C.onBackground }}>
                  {stats.owned} coladas <span style={{ color: C.textDim }}>·</span> {stats.missing} faltando
                </div>
              </div>
              <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: C.border }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${stats.percent}%`,
                    backgroundColor: C.primary,
                    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>
            </motion.div>

            {/* ═════ Search ═════ */}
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
                className="w-full rounded-xl py-3 pl-12 pr-4 text-sm outline-none transition-colors placeholder:text-[#525252]"
                style={{
                  backgroundColor: C.inputBg,
                  border: `1px solid ${C.border}`,
                  color: C.onBackground,
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                }}
              />
            </motion.div>

            {/* ═════ Filtros ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.12 }}
              className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4"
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
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: gi * 0.03 }}
                    className="flex flex-col gap-2"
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

      {/* Toast */}
      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />

      {/* Modal */}
      <StickerDetailModal
        sticker={selectedSticker}
        onClose={() => setSelectedSticker(null)}
        onIncrement={() => selectedSticker && handleIncrement(selectedSticker.id)}
        onDecrement={() => selectedSticker && handleDecrement(selectedSticker.id)}
        isUpdating={selectedSticker ? updating.has(selectedSticker.id) : false}
      />
    </div>
  )
}
