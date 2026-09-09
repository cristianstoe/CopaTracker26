import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { dashboardApi, getApiErrorMessage } from '../lib/api'
import { useAlbumStickers } from '../lib/album-store'
import { getTopCollectedSections } from '../lib/section-helpers'
import ProgressBar from '../components/ui/progress-bar'
import Confetti from '../components/animations/confetti'
import Toast from '../components/ui/toast'
import { DashboardSkeleton } from '../components/skeletons'
import UserMenu from '../components/ui/user-menu'

/* ─── Stitch tokens (exact from design system) ─── */
const C = {
  bgPage:       '#050505',
  glassBg:      'rgba(16, 16, 16, 0.7)',
  glassBorder:  '#252525',
  primary:      '#4edea3',
  onPrimary:    '#003824',
  secondary:    '#ffb95f',
  tertiary:     '#adc6ff',
  tertiaryContainer: '#71a1ff',
  onBackground: '#e5e2e1',
  onSurfaceVar: '#bbcabf',
  surfaceHigh:  '#2a2a2a',
  inputBg:      '#101010',
  navHover:     '#181818',
  iconCircle:   '#1a1a1a',
  iconHover:    '#252525',
} as const

interface SectionProgress {
  section: string
  total: number
  obtained: number
  percent: number
}

interface DashboardData {
  album: { id: number; name: string; inviteCode: string }
  stats: {
    totalMain: number
    obtained: number
    missing: number
    duplicates: number
    percent: number
  }
  sections: SectionProgress[]
}

/* Reusable glass-card style object */
const glassStyle = {
  background: C.glassBg,
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  border: `1px solid ${C.glassBorder}`,
} as React.CSSProperties

export default function DashboardPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const {
    stickers: allStickers,
    stats: storeStats,
    sections: storeSections,
    loaded: storeLoaded,
    batchAddByCode,
  } = useAlbumStickers(albumId)

  const [data, setData] = useState<DashboardData | null>(null)
  const [loadingDashboard, setLoadingDashboard] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)

  /* Search / Add */
  const [searchCode, setSearchCode] = useState('')
  const [adding, setAdding] = useState(false)

  /* Toast */
  const [toastMessage, setToastMessage] = useState('')
  const [toastVisible, setToastVisible] = useState(false)
  const [toastVariant, setToastVariant] = useState<'success' | 'error'>('success')

  const showToast = (message: string, variant: 'success' | 'error' = 'success') => {
    setToastMessage(message)
    setToastVariant(variant)
    setToastVisible(true)
    setTimeout(() => setToastVisible(false), 2000)
  }

  /* Load dashboard */
  useEffect(() => {
    if (!user || !albumId || isNaN(albumId)) return
    setLoadingDashboard(true)
    dashboardApi.get(albumId)
      .then((res) => {
        setData(res)
        if (res.stats?.percent === 100) setShowConfetti(true)
      })
      .catch((err) => console.error('Erro ao carregar dashboard:', err))
      .finally(() => setLoadingDashboard(false))
  }, [user, albumId])

  useEffect(() => {
    if (storeLoaded && storeStats.percent === 100) setShowConfetti(true)
  }, [storeLoaded, storeStats.percent])

  /* Add sticker */
  const handleAddSticker = async () => {
    const code = searchCode.trim().toUpperCase()
    if (!code || !albumId) return
    setAdding(true)
    try {
      const result = await batchAddByCode(code)
      if (result?.invalid?.includes(code)) {
        showToast('Figurinha não encontrada', 'error')
        return
      }
      showToast('Figurinha adicionada!')
      setSearchCode('')
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Erro ao adicionar figurinha'), 'error')
    } finally {
      setAdding(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleAddSticker()
  }

  const sections = storeLoaded ? storeSections : data?.sections || []
  const topSections = useMemo(() => getTopCollectedSections(sections, 4), [sections])
  const stats = storeLoaded ? storeStats : data?.stats
  const loading = loadingDashboard && !storeLoaded

  /* Extras Coca-Cola count */
  const cocaCount = useMemo(() => {
    return allStickers.filter(
      (s) =>
        (s.section === 'Coca-Cola' || /^CC\d+$/i.test(s.code)) &&
        s.quantity > 0
    ).length
  }, [allStickers])

  if (!user) {
    return (
      <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
        <div className="max-w-md mx-auto px-4 pt-5 pb-5">
          <DashboardSkeleton />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
      <div className="max-w-md mx-auto px-4 pt-5 pb-5 space-y-5">
        {loading ? (
          <DashboardSkeleton />
        ) : !data && !storeLoaded ? (
          <div className="text-center py-16">
            <p className="text-sm" style={{ color: C.onSurfaceVar }}>Erro ao carregar dashboard.</p>
          </div>
        ) : (
          <>
            {/* ═════ Header ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <button
                  onClick={() => navigate('/')}
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                  style={{ backgroundColor: C.surfaceHigh, border: `1px solid ${C.glassBorder}`, color: C.onSurfaceVar }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M19 12H5M12 19l-7-7 7-7"/>
                  </svg>
                </button>
                <div>
                  <h1
                    className="text-lg font-semibold tracking-tight"
                    style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground }}
                  >
                    Copa<span style={{ color: C.primary }}>Tracker26</span>
                  </h1>
                  <p className="text-[11px] mt-0.5" style={{ color: C.onSurfaceVar }}>
                    Álbum compartilhado · Copa 2026
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Settings */}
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
                {/* User Menu */}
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

            {/* ═════ Progresso Principal ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.05 }}
              className="rounded-xl p-4 relative overflow-hidden"
              style={glassStyle}
            >
              {/* Ambient glow */}
              <div
                className="absolute -right-10 -top-10 w-40 h-40 rounded-full blur-3xl pointer-events-none"
                style={{ backgroundColor: 'rgba(78, 222, 163, 0.10)' }}
              />

              <div className="relative flex justify-between items-end">
                <div className="flex flex-col">
                  <span
                    className="text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: C.onSurfaceVar }}
                  >
                    Progresso Principal
                  </span>
                  <div className="mt-1" style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground }}>
                    <span className="text-[28px] font-bold leading-none">{stats?.obtained}</span>
                    <span className="text-base font-semibold" style={{ color: C.onSurfaceVar }}> / {stats?.totalMain}</span>
                  </div>
                </div>
                <div
                  className="text-xl font-bold leading-none"
                  style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.primary }}
                >
                  {stats?.percent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%
                </div>
              </div>

              {/* Thin progress bar */}
              <div className="relative mt-4 w-full h-1 rounded-full overflow-hidden" style={{ backgroundColor: C.glassBorder }}>
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${Math.min(100, stats?.percent || 0)}%`,
                    backgroundColor: C.primary,
                    transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              </div>

              <p className="relative mt-3 text-sm leading-relaxed" style={{ color: C.onSurfaceVar }}>
                Faltam <span className="font-semibold" style={{ color: C.onBackground }}>{stats?.missing}</span> figurinhas para completar o álbum principal.
              </p>
            </motion.div>

            {/* ═════ Stats Grid 2×2 ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.1 }}
              className="grid grid-cols-2 gap-2"
            >
              {/* Coladas */}
              <div className="rounded-lg p-2 flex flex-col gap-1 relative overflow-hidden" style={glassStyle}>
                <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: C.onSurfaceVar }}>Coladas</span>
                <span className="text-xl font-bold leading-none" style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.primary }}>
                  {stats?.obtained}
                </span>
              </div>

              {/* Faltando */}
              <div className="rounded-lg p-2 flex flex-col gap-1 relative overflow-hidden" style={glassStyle}>
                <span className="text-[10px] font-bold uppercase tracking-[0.1em]" style={{ color: C.onSurfaceVar }}>Faltando</span>
                <span className="text-xl font-bold leading-none" style={{ fontFamily: "'Space Grotesk', sans-serif", color: '#a3a3a3' }}>
                  {stats?.missing}
                </span>
              </div>

              {/* Repetidas — com glow laranja */}
              <div className="rounded-lg p-2 flex flex-col gap-1 relative overflow-hidden" style={glassStyle}>
                <div
                  className="absolute top-0 right-0 w-16 h-16 rounded-bl-full blur-xl pointer-events-none"
                  style={{ backgroundColor: 'rgba(255, 185, 95, 0.10)' }}
                />
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] relative" style={{ color: C.onSurfaceVar }}>Repetidas</span>
                <span className="text-xl font-bold leading-none relative" style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.secondary }}>
                  {stats?.duplicates}
                </span>
              </div>

              {/* Extras / Álbum — com glow azul */}
              <div className="rounded-lg p-2 flex flex-col gap-1 relative overflow-hidden" style={glassStyle}>
                <div
                  className="absolute top-0 right-0 w-16 h-16 rounded-bl-full blur-xl pointer-events-none"
                  style={{ backgroundColor: 'rgba(113, 161, 255, 0.10)' }}
                />
                <span className="text-[10px] font-bold uppercase tracking-[0.1em] relative" style={{ color: C.onSurfaceVar }}>Extras Coca-Cola</span>
                <span className="text-xl font-bold leading-none relative" style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.tertiaryContainer }}>
                  {cocaCount}
                </span>
              </div>
            </motion.div>

            {/* ═════ Search + Adicionar ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.15 }}
              className="space-y-2"
            >
              {/* Search */}
              <div className="relative w-full">
                <svg
                  width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                  className="absolute left-3 top-1/2 -translate-y-1/2 shrink-0"
                  style={{ color: C.onSurfaceVar }}
                >
                  <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
                <input
                  type="text"
                  value={searchCode}
                  onChange={(e) => setSearchCode(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Digite BRA18, ARG7 ou nome..."
                  className="w-full rounded-lg pl-10 pr-3 py-2.5 text-sm outline-none transition-colors placeholder:text-[#525252]"
                  style={{
                    backgroundColor: C.inputBg,
                    border: `1px solid ${C.glassBorder}`,
                    color: C.onBackground,
                    fontFamily: "'Be Vietnam Pro', sans-serif",
                  }}
                />
              </div>

              {/* Botão Adicionar */}
              <motion.button
                whileTap={{ scale: 0.97 }}
                onClick={handleAddSticker}
                disabled={adding || !searchCode.trim()}
                className="w-full flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98]"
                style={{
                  backgroundColor: C.primary,
                  color: C.onPrimary,
                  fontFamily: "'Space Grotesk', sans-serif",
                }}
              >
                {adding ? (
                  <span className="animate-pulse">Adicionando...</span>
                ) : (
                  <>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    Adicionar
                  </>
                )}
              </motion.button>
            </motion.div>

            {/* ═════ Cards de Navegação ═════ */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.2 }}
              className="grid grid-cols-3 gap-2"
            >
              {[
                {
                  label: 'Faltantes',
                  path: `/albums/${albumId}/missing`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                  ),
                  iconColor: C.onSurfaceVar,
                },
                {
                  label: 'Repetidas',
                  path: `/albums/${albumId}/duplicates`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17 1l4 4-4 4" /><path d="M3 11V9a4 4 0 0 1 4-4h14" />
                      <path d="M7 23l-4-4 4-4" /><path d="M21 13v2a4 4 0 0 1-4 4H3" />
                    </svg>
                  ),
                  iconColor: C.secondary,
                },
                {
                  label: 'Álbum',
                  path: `/albums/${albumId}/checklist`,
                  icon: (
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                  ),
                  iconColor: C.primary,
                },
              ].map((item) => (
                <motion.button
                  key={item.label}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => navigate(item.path)}
                  className="group rounded-lg p-2 flex flex-col items-center justify-center gap-1.5 transition-colors"
                  style={glassStyle}
                >
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center transition-colors"
                    style={{ backgroundColor: C.iconCircle }}
                  >
                    <div className="group-hover:transition-colors" style={{ color: item.iconColor }}>
                      {item.icon}
                    </div>
                  </div>
                  <span
                    className="text-[11px] text-center transition-colors"
                    style={{ color: C.onSurfaceVar, fontFamily: "'Be Vietnam Pro', sans-serif" }}
                  >
                    {item.label}
                  </span>
                </motion.button>
              ))}
            </motion.div>

            {/* ═════ Destaques por Seção ═════ */}
            {topSections.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.25 }}
                className="space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.12em]" style={{ color: C.onSurfaceVar }}>
                    Destaques por Seção
                  </span>
                  <button
                    onClick={() => navigate(`/albums/${albumId}/sections`)}
                    className="text-[11px] font-semibold transition-opacity hover:opacity-80"
                    style={{ color: C.primary }}
                  >
                    Ver todas
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {topSections.map((sec) => (
                    <div key={sec.section} className="rounded-lg p-3" style={glassStyle}>
                      <p className="text-[11px] font-medium truncate" style={{ color: C.onSurfaceVar }}>
                        {sec.section}
                      </p>
                      <div className="mt-2">
                        <ProgressBar value={sec.obtained} max={sec.total} size="sm" />
                      </div>
                      <p className="text-[11px] mt-1.5" style={{ color: C.onSurfaceVar }}>
                        {sec.obtained}/{sec.total} · {sec.percent}%
                      </p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </>
        )}
      </div>

      <Toast
        message={toastMessage}
        visible={toastVisible}
        onDismiss={() => setToastVisible(false)}
        variant={toastVariant}
      />

      <Confetti active={showConfetti} onComplete={() => setShowConfetti(false)} />
    </div>
  )
}
