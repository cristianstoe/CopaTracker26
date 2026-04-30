import { useEffect, useState, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { stickerApi } from '../lib/api'
import { getFlagSrc } from '../lib/flags'
import { formatMissingList, copyToClipboard } from '../lib/export'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import Toast from '../components/ui/toast'
import { StatsPageSkeleton } from '../components/skeletons'

/* ─── Stitch tokens ─── */
const C = {
  bgPage:       '#050505',
  glassBg:      'rgba(16, 16, 16, 0.7)',
  glassBorder:  '#252525',
  primary:      '#4edea3',
  primaryContainer: '#10b981',
  onPrimary:    '#003824',
  secondary:    '#ffb95f',
  onSurfaceVar: '#bbcabf',
  onBackground: '#e5e2e1',
  surfaceHigh:  '#2a2a2a',
  inputBg:      '#101010',
  chipBg:       '#101010',
  navHover:     '#181818',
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

type FilterKey = 'all' | 'teams' | 'specials' | 'coca'

const filters: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'Todos' },
  { key: 'teams', label: 'Seleções' },
  { key: 'specials', label: 'Especiais' },
  { key: 'coca', label: 'Coca-Cola' },
]

/* Helper: detecta categoria do sticker */
function getStickerCategory(s: Sticker): FilterKey {
  const code = s.code.toUpperCase()
  const section = s.section.toUpperCase()
  const type = s.type.toUpperCase()

  // Coca-Cola
  if (code.startsWith('CC') || section.includes('COCA') || s.isPromo) return 'coca'

  // Especiais (FWC, Panini, etc.)
  if (code.startsWith('FWC') || section.includes('FWC') || type === 'SPECIAL') return 'specials'

  // Seleções/Teams
  if (s.groupName || type === 'TEAM' || type === 'PLAYER') return 'teams'

  return 'all'
}

/* Helper: agrupa stickers */
function groupStickers(stickers: Sticker[]): { group: string; flagSrc: string | null; items: Sticker[] }[] {
  const map = new Map<string, Sticker[]>()

  for (const s of stickers) {
    const key = s.groupName || s.section || 'Outros'
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(s)
  }

  // Ordenar cada grupo por sortOrder
  for (const [, arr] of map) {
    arr.sort((a, b) => a.sortOrder - b.sortOrder)
  }

  // Converter para array ordenado
  const entries = Array.from(map.entries())
  // Ordenar grupos: primeiro os que têm bandeira, depois por nome
  entries.sort((a, b) => {
    const aHasFlag = !!getFlagSrc(a[1][0].code)
    const bHasFlag = !!getFlagSrc(b[1][0].code)
    if (aHasFlag && !bHasFlag) return -1
    if (!aHasFlag && bHasFlag) return 1
    return a[0].localeCompare(b[0])
  })

  return entries.map(([group, items]) => ({
    group,
    flagSrc: getFlagSrc(items[0].code),
    items,
  }))
}

export default function MissingPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [albumName, setAlbumName] = useState('')
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [updating, setUpdating] = useState<Set<number>>(new Set())
  const [toast, setToast] = useState('')
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)

  const fetchStickers = useCallback(async () => {
    if (!albumId || isNaN(albumId)) return
    setLoading(true)
    try {
      const params: any = { status: 'missing' }
      if (search.trim()) params.search = search.trim()

      const res = await stickerApi.list(albumId, params)
      setAlbumName(res.album?.name || 'Álbum')
      setStickers(res.stickers || [])
    } catch (err) {
      console.error('Erro ao carregar faltantes:', err)
    } finally {
      setLoading(false)
    }
  }, [albumId, search])

  useEffect(() => {
    if (!user) return
    fetchStickers()
  }, [user, fetchStickers])

  /* Filtrar stickers */
  const filteredStickers = useMemo(() => {
    let result = stickers
    if (activeFilter !== 'all') {
      result = result.filter((s) => getStickerCategory(s) === activeFilter)
    }
    return result
  }, [stickers, activeFilter])

  /* Agrupar */
  const grouped = useMemo(() => groupStickers(filteredStickers), [filteredStickers])

  const handleIncrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    let previousSticker: Sticker | null = null
    let previousSelected = selectedSticker
    setUpdating((prev) => new Set(prev).add(stickerId))
    setStickers((prev) => {
      previousSticker = prev.find((s) => s.id === stickerId) || null
      return prev.filter((s) => s.id !== stickerId)
    })
    if (selectedSticker?.id === stickerId) {
      setSelectedSticker(null)
    }
    try {
      await stickerApi.increment(albumId, stickerId)
      setStickers((prev) => prev.filter((s) => s.id !== stickerId))
      if (selectedSticker?.id === stickerId) {
        setSelectedSticker(null)
      }
      setToast('Figurinha adicionada!')
      setTimeout(() => setToast(''), 1500)
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      if (previousSticker) {
        setStickers((prev) => {
          const without = prev.filter((s) => s.id !== stickerId)
          return [...without, previousSticker!].sort((a, b) => a.sortOrder - b.sortOrder)
        })
      }
      setSelectedSticker(previousSelected)
      setToast('Erro ao adicionar figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  const handleCopy = async () => {
    const text = formatMissingList(albumName, filteredStickers)
    const ok = await copyToClipboard(text)
    setToast(ok ? 'Lista copiada!' : 'Erro ao copiar')
    setTimeout(() => setToast(''), 2000)
  }

  const userInitials = user?.name?.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() || '?'

  if (!user) {
    return (
      <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
        <div className="max-w-md mx-auto px-4 pt-5 pb-5">
          <StatsPageSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
      <div className="max-w-md mx-auto px-4 pt-5 pb-5 space-y-5">
        {loading ? (
          <StatsPageSkeleton />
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
                  style={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.glassBorder}`, color: C.onSurfaceVar }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="3"/>
                    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                  </svg>
                </button>
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.glassBorder}`, color: C.onSurfaceVar }}
                >
                  {userInitials}
                </div>
              </div>
            </motion.div>

            {/* ═════ Título + Stats + Copiar ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.05 }}
              className="flex items-end justify-between"
            >
              <div>
                <h2
                  className="text-[32px] font-bold leading-tight"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground, letterSpacing: '-0.02em' }}
                >
                  Faltantes
                </h2>
                <p className="text-sm mt-1" style={{ color: C.onSurfaceVar }}>
                  {filteredStickers.length} figurinhas ainda faltam
                </p>
              </div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleCopy}
                className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-bold uppercase tracking-[0.1em] transition-opacity hover:opacity-90"
                style={{ backgroundColor: C.primaryContainer, color: C.onPrimary }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
                Copiar lista
              </motion.button>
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
                placeholder="Buscar código, país ou jogador..."
                className="w-full rounded-xl py-3 pl-12 pr-4 text-sm outline-none transition-colors placeholder:text-[#525252]"
                style={{
                  backgroundColor: C.inputBg,
                  border: `1px solid ${C.glassBorder}`,
                  color: C.onBackground,
                  fontFamily: "'Be Vietnam Pro', sans-serif",
                }}
              />
            </motion.div>

            {/* ═════ Filtros ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.15 }}
              className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4"
            >
              {filters.map((f) => {
                const isActive = activeFilter === f.key
                return (
                  <button
                    key={f.key}
                    onClick={() => setActiveFilter(f.key)}
                    className="shrink-0 px-4 py-1.5 rounded-full text-[12px] font-bold uppercase tracking-[0.1em] whitespace-nowrap transition-all"
                    style={{
                      backgroundColor: isActive ? C.primaryContainer : C.inputBg,
                      color: isActive ? C.onPrimary : C.onSurfaceVar,
                      border: `1px solid ${isActive ? C.primaryContainer : C.glassBorder}`,
                    }}
                  >
                    {f.label}
                  </button>
                )
              })}
            </motion.div>

            {/* ═════ Lista por Seleção ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.2 }}
              className="flex flex-col gap-5"
            >
              {grouped.length === 0 ? (
                <div className="text-center py-12">
                  <div
                    className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4"
                    style={{ backgroundColor: 'rgba(78, 222, 163, 0.12)', border: `1px solid rgba(78, 222, 163, 0.2)` }}
                  >
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.primary }}>
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
                    </svg>
                  </div>
                  <p className="text-sm font-semibold" style={{ color: C.onSurfaceVar }}>
                    {activeFilter === 'all' ? 'Álbum completo!' : 'Nenhuma figurinha nesta categoria'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: '#525252' }}>
                    {activeFilter === 'all'
                      ? 'Você não tem nenhuma figurinha faltante.'
                      : 'Tente outro filtro.'}
                  </p>
                </div>
              ) : (
                grouped.map((g, gi) => (
                  <motion.section
                    key={g.group}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: gi * 0.05 }}
                    className="flex flex-col gap-2"
                  >
                    {/* Grupo header */}
                    <div className="flex items-center gap-2">
                      {g.flagSrc ? (
                        <img
                          src={g.flagSrc}
                          alt=""
                          className="w-6 h-4 rounded-sm object-cover"
                          draggable={false}
                        />
                      ) : (
                        <div className="w-6 h-4 rounded-sm" style={{ backgroundColor: C.surfaceHigh }} />
                      )}
                      <h3
                        className="text-base font-semibold"
                        style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onSurfaceVar }}
                      >
                        {g.group}
                      </h3>
                      <span className="text-sm ml-auto" style={{ color: '#525252' }}>
                        {g.items.length} faltante{g.items.length !== 1 ? 's' : ''}
                      </span>
                    </div>

                    {/* Chips */}
                    <div className="flex flex-wrap gap-2">
                      {g.items.map((sticker) => (
                        <motion.button
                          key={sticker.id}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setSelectedSticker(sticker)}
                          className="px-3 py-1.5 text-sm font-medium rounded transition-colors hover:border-primary-container"
                          style={{
                            backgroundColor: C.chipBg,
                            border: `1px solid ${C.glassBorder}`,
                            color: C.onBackground,
                            fontFamily: "'Space Grotesk', sans-serif",
                            minWidth: '64px',
                          }}
                        >
                          {sticker.code}
                        </motion.button>
                      ))}
                    </div>
                  </motion.section>
                ))
              )}
            </motion.div>
          </>
        )}
      </div>

      {/* ═════ FAB (mobile) ═════ */}
      <div className="fixed bottom-24 right-4 z-40 md:hidden">
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={handleCopy}
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
          style={{ backgroundColor: C.primaryContainer, color: C.onPrimary }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </motion.button>
      </div>

      {/* ═════ Toast ═════ */}
      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />

      {/* ═════ Modal ═════ */}
      <StickerDetailModal
        sticker={selectedSticker}
        onClose={() => setSelectedSticker(null)}
        onIncrement={() => selectedSticker && handleIncrement(selectedSticker.id)}
        onDecrement={() => {}}
        isUpdating={selectedSticker ? updating.has(selectedSticker.id) : false}
      />
    </div>
  )
}
