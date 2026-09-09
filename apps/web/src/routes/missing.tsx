import { useDeferredValue, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { getApiErrorMessage } from '../lib/api'
import { getFlagSrc } from '../lib/flags'
import { formatMissingList, copyToClipboard, type CopyMode } from '../lib/export'
import { filterAlbumStickers, useAlbumStickers, type AlbumSticker } from '../lib/album-store'
import Toast from '../components/ui/toast'
import { StatsPageSkeleton } from '../components/skeletons'
import { haptic } from '../lib/haptic'
import UserMenu from '../components/ui/user-menu'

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

type Sticker = AlbumSticker

type FilterKey = 'all' | 'teams' | 'specials' | 'coca'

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
  const { user, logout } = useAuth()
  const {
    album,
    stickers: allStickers,
    loading,
    pendingIds,
    increment,
  } = useAlbumStickers(albumId)

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all')
  const [toast, setToast] = useState('')
  const [isLocked, setIsLocked] = useState(false)
  const [copyMenuOpen, setCopyMenuOpen] = useState(false)

  /* Filtrar stickers */
  const filteredStickers = useMemo(() => {
    let result = filterAlbumStickers(allStickers, deferredSearch).filter((s) => s.quantity === 0)
    if (activeFilter !== 'all') {
      result = result.filter((s) => getStickerCategory(s) === activeFilter)
    }
    return result
  }, [allStickers, deferredSearch, activeFilter])

  /* Agrupar */
  const grouped = useMemo(() => groupStickers(filteredStickers), [filteredStickers])

  const handleIncrement = async (stickerId: number) => {
    if (isLocked) return
    if (pendingIds.has(stickerId)) return
    try {
      await increment(stickerId)
      haptic('light')
      setToast('Figurinha adicionada!')
      setTimeout(() => setToast(''), 1500)
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      setToast(getApiErrorMessage(err, 'Erro ao adicionar figurinha'))
      setTimeout(() => setToast(''), 2000)
    }
  }

  const handleCopy = async (mode: CopyMode) => {
    const stickers = filteredStickers.map((s) => ({
      code: s.code,
      title: s.title,
      section: s.section,
      type: s.type,
      isPromo: s.isPromo,
      sortOrder: s.sortOrder,
    }))
    const text = formatMissingList(album?.name || 'Álbum', user?.name || 'Eu', stickers, mode)
    const ok = await copyToClipboard(text)
    setToast(ok ? 'Lista copiada!' : 'Erro ao copiar')
    setTimeout(() => setToast(''), 2000)
    setCopyMenuOpen(false)
  }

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
        {loading && allStickers.length === 0 ? (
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
                <UserMenu
                  name={user.name}
                  image={user.image}
                  isAdmin={user.isAdmin}
                  onLogout={() => logout().then(() => navigate('/login'))}
                  avatarClassName="w-8 h-8 text-[10px] font-bold"
                  avatarStyle={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.glassBorder}`, color: C.onSurfaceVar }}
                />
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
              {/* ═════ FAB Copiar (desktop) ═════ */}
              <div className="relative shrink-0">
                <AnimatePresence>
                  {copyMenuOpen && (
                    <>
                      <motion.button
                        type="button"
                        aria-label="Fechar menu de cópia"
                        className="fixed inset-0 z-0 cursor-default bg-transparent"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setCopyMenuOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                        className="absolute top-12 right-0 z-10 w-[240px] overflow-hidden rounded-2xl"
                        style={{
                          backgroundColor: 'rgba(16, 16, 16, 0.96)',
                          border: `1px solid ${C.glassBorder}`,
                          boxShadow: '0 18px 44px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.05)',
                          backdropFilter: 'blur(14px)',
                        }}
                      >
                        <div className="px-3 py-2.5 border-b" style={{ borderColor: C.glassBorder }}>
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: '#a3a3a3' }}>
                            Copiar como
                          </p>
                        </div>
                        <div className="p-1.5">
                          {[
                            {
                              mode: 'formatted' as CopyMode,
                              label: 'Formatado',
                              desc: 'Com emojis, grupos e separadores',
                              accent: '#4edea3',
                              icon: (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                                </svg>
                              ),
                            },
                            {
                              mode: 'compact' as CopyMode,
                              label: 'Compacto',
                              desc: 'Uma linha só, ideal para grupos',
                              accent: '#ffb95f',
                              icon: (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                                </svg>
                              ),
                            },
                            {
                              mode: 'csv' as CopyMode,
                              label: 'CSV',
                              desc: 'Para planilha Excel / Sheets',
                              accent: '#3b82f6',
                              icon: (
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                                </svg>
                              ),
                            },
                          ].map((action, index) => (
                            <motion.button
                              key={action.mode}
                              initial={{ opacity: 0, x: 10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 8 }}
                              transition={{ delay: index * 0.035, type: 'spring', stiffness: 360, damping: 28 }}
                              whileTap={{ scale: 0.98 }}
                              onClick={() => handleCopy(action.mode)}
                              className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors"
                              style={{ color: C.onSurfaceVar }}
                              onMouseEnter={(event) => {
                                event.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.045)'
                              }}
                              onMouseLeave={(event) => {
                                event.currentTarget.style.backgroundColor = 'transparent'
                              }}
                            >
                              <span
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                                style={{
                                  backgroundColor: `${action.accent}20`,
                                  color: action.accent,
                                  border: `1px solid ${action.accent}33`,
                                }}
                              >
                                {action.icon}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-[13px] font-bold leading-tight" style={{ color: C.onBackground }}>
                                  {action.label}
                                </span>
                                <span className="mt-0.5 block text-[11px] leading-tight" style={{ color: '#a3a3a3' }}>
                                  {action.desc}
                                </span>
                              </span>
                            </motion.button>
                          ))}
                        </div>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
                <motion.button
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCopyMenuOpen((prev) => !prev)}
                  className="shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-[12px] font-bold uppercase tracking-[0.1em] transition-opacity hover:opacity-90"
                  style={{ backgroundColor: C.primaryContainer, color: C.onPrimary }}
                >
                  <motion.svg
                    width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                    animate={{ rotate: copyMenuOpen ? 45 : 0 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                  >
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </motion.svg>
                  Copiar lista
                </motion.button>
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
                    transition={{ delay: Math.min(gi, 6) * 0.03 }}
                    className="album-group-section flex flex-col gap-2"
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
                          whileTap={isLocked ? {} : { scale: 0.95 }}
                          onClick={() => handleIncrement(sticker.id)}
                          disabled={isLocked || pendingIds.has(sticker.id)}
                          className="px-3 py-1.5 text-sm font-medium rounded transition-colors hover:border-primary-container disabled:opacity-40 disabled:cursor-not-allowed"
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

      {/* ═════ FAB — Copiar lista (mobile) ═════ */}
      <div className="fixed bottom-24 right-20 z-40 md:hidden">
        <AnimatePresence>
          {copyMenuOpen && (
            <>
              <motion.button
                type="button"
                aria-label="Fechar menu de cópia"
                className="fixed inset-0 z-0 cursor-default bg-transparent"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setCopyMenuOpen(false)}
              />
              <motion.div
                initial={{ opacity: 0, y: 14, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                className="absolute bottom-16 right-0 z-10 w-[218px] overflow-hidden rounded-2xl"
                style={{
                  backgroundColor: 'rgba(16, 16, 16, 0.96)',
                  border: `1px solid ${C.glassBorder}`,
                  boxShadow: '0 18px 44px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.05)',
                  backdropFilter: 'blur(14px)',
                }}
              >
                <div className="px-3 py-2.5 border-b" style={{ borderColor: C.glassBorder }}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: '#a3a3a3' }}>
                    Copiar como
                  </p>
                </div>
                <div className="p-1.5">
                  {[
                    {
                      mode: 'formatted' as CopyMode,
                      label: 'Formatado',
                      desc: 'Com emojis e grupos',
                      accent: '#4edea3',
                    },
                    {
                      mode: 'compact' as CopyMode,
                      label: 'Compacto',
                      desc: 'Uma linha só',
                      accent: '#ffb95f',
                    },
                    {
                      mode: 'csv' as CopyMode,
                      label: 'CSV',
                      desc: 'Para planilha',
                      accent: '#3b82f6',
                    },
                  ].map((action, index) => (
                    <motion.button
                      key={action.mode}
                      initial={{ opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ delay: index * 0.035, type: 'spring', stiffness: 360, damping: 28 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => handleCopy(action.mode)}
                      className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors"
                      style={{ color: C.onSurfaceVar }}
                      onMouseEnter={(event) => {
                        event.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.045)'
                      }}
                      onMouseLeave={(event) => {
                        event.currentTarget.style.backgroundColor = 'transparent'
                      }}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${action.accent}20`,
                          color: action.accent,
                          border: `1px solid ${action.accent}33`,
                        }}
                      >
                        {action.mode === 'formatted' && (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>
                          </svg>
                        )}
                        {action.mode === 'compact' && (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
                          </svg>
                        )}
                        {action.mode === 'csv' && (
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                          </svg>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-bold leading-tight" style={{ color: C.onBackground }}>
                          {action.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-tight" style={{ color: '#a3a3a3' }}>
                          {action.desc}
                        </span>
                      </span>
                    </motion.button>
                  ))}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
        <motion.button
          whileTap={{ scale: 0.92 }}
          animate={{ rotate: copyMenuOpen ? 45 : 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 26 }}
          onClick={() => setCopyMenuOpen((prev) => !prev)}
          className="w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
          style={{
            backgroundColor: copyMenuOpen ? C.surfaceHigh : C.primaryContainer,
            color: copyMenuOpen ? C.onBackground : C.onPrimary,
            border: `1px solid ${copyMenuOpen ? C.glassBorder : 'rgba(78, 222, 163, 0.35)'}`,
            boxShadow: copyMenuOpen ? '0 12px 30px rgba(0,0,0,0.28)' : '0 14px 34px rgba(78,222,163,0.22)',
          }}
          aria-expanded={copyMenuOpen}
          aria-label={copyMenuOpen ? 'Fechar menu de cópia' : 'Abrir menu de cópia'}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
          </svg>
        </motion.button>
      </div>

      {/* ═════ FAB — Lock/Unlock ═════ */}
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

      {/* ═════ Toast ═════ */}
      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </div>
  )
}
