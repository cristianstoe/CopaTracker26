import { useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import { dashboardApi } from '../lib/api'
import { getTopCollectedSections } from '../lib/section-helpers'
import ProgressBar from '../components/ui/progress-bar'
import Card from '../components/ui/card'
import Confetti from '../components/animations/confetti'
import { DashboardSkeleton } from '../components/skeletons'

interface SectionProgress {
  section: string
  total: number
  obtained: number
  percent: number
}

interface RecentEvent {
  id: number
  type: string
  userName: string | null
  payload: Record<string, any> | null
  createdAt: string
}

interface DashboardData {
  album: {
    id: number
    name: string
    inviteCode: string
  }
  stats: {
    totalMain: number
    obtained: number
    missing: number
    duplicates: number
    percent: number
  }
  sections: SectionProgress[]
  recentEvents: RecentEvent[]
}

export default function DashboardPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showConfetti, setShowConfetti] = useState(false)

  useEffect(() => {
    if (!user || !albumId || isNaN(albumId)) return
    setLoading(true)
    dashboardApi.get(albumId)
      .then((res) => {
        setData(res)
        // Trigger confetti when album reaches 100%
        if (res.stats?.percent === 100) {
          setShowConfetti(true)
        }
      })
      .catch((err) => console.error('Erro ao carregar dashboard:', err))
      .finally(() => setLoading(false))
  }, [user, albumId])

  const topSections = useMemo(() => getTopCollectedSections(data?.sections || [], 4), [data?.sections])

  if (!user) {
    return (
      <div className="min-h-[100dvh] bg-transparent pb-24">
        {/* Header skeleton */}
        <div className="sticky top-0 z-20 bg-[var(--bg-base)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
          <div className="max-w-md mx-auto px-4 py-3.5 flex items-center gap-3">
            <div className="flex-shrink-0 w-9 h-9 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)]" />
            <div className="flex-1 h-5 bg-[var(--bg-surface)] rounded-[var(--radius-sm)] skeleton" />
          </div>
        </div>
        <DashboardSkeleton />
      </div>
    )
  }

  const stats = data?.stats
  const events = data?.recentEvents || []

  function formatEventText(event: RecentEvent): string {
    const actor = event.userName || 'Alguém'
    const p = event.payload
    switch (event.type) {
      case 'sticker_added':
        return p?.code ? `${actor} adicionou ${p.code}` : `${actor} adicionou uma figurinha`
      case 'sticker_removed':
        return p?.code ? `${actor} removeu ${p.code}` : `${actor} removeu uma figurinha`
      case 'member_joined':
        return `${actor} entrou no álbum`
      case 'member_left':
        return `${actor} removeu um membro`
      case 'album_created':
        return `Álbum criado`
      case 'album_updated':
        return `Álbum atualizado`
      default:
        return `${actor} realizou uma ação`
    }
  }

  function timeAgo(dateStr: string): string {
    const date = new Date(dateStr)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMin = Math.floor(diffMs / 60000)
    if (diffMin < 1) return 'agora'
    if (diffMin < 60) return `${diffMin}min`
    const diffH = Math.floor(diffMin / 60)
    if (diffH < 24) return `${diffH}h`
    const diffD = Math.floor(diffH / 24)
    return `${diffD}d`
  }

  const eventIcon = (type: string): React.ReactNode => {
    switch (type) {
      case 'sticker_added': return <span className="text-xs">+</span>
      case 'sticker_removed': return <span className="text-xs">−</span>
      case 'member_joined':
        return (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
          </svg>
        )
      case 'member_left':
        return (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
            <circle cx="12" cy="7" r="4"/>
            <line x1="16" y1="11" x2="22" y2="5"/>
            <line x1="22" y1="11" x2="16" y2="5"/>
          </svg>
        )
      case 'album_created':
        return (
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
          </svg>
        )
      default: return <span className="text-xs">•</span>
    }
  }

  const eventIconClass = (type: string) => {
    switch (type) {
      case 'sticker_added': return 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]'
      case 'sticker_removed': return 'bg-[var(--accent-danger-dim)] text-[var(--accent-danger)]'
      case 'member_joined': return 'bg-[var(--accent-info-dim)] text-[var(--accent-info)]'
      default: return 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
    }
  }

  return (
    <div className="min-h-[100dvh] bg-transparent pb-24">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[var(--bg-base)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-md mx-auto px-4 py-3.5 flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="flex-shrink-0 w-9 h-9 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6"/></svg>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-base font-bold text-[var(--text-primary)] truncate">{data?.album.name || 'Álbum'}</h1>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-5 space-y-6">
        {loading ? (
          <DashboardSkeleton />
        ) : !data ? (
          <div className="text-center py-16">
            <p className="text-sm text-[var(--text-muted)]">Erro ao carregar dashboard.</p>
          </div>
        ) : (
          <>
            {/* Hero Progress */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            >
            <Card variant="elevated" className="p-5 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-[var(--accent-primary)]/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
              <div className="relative">
                <div className="flex items-end justify-between mb-3">
                  <div>
                    <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-1">Progresso do álbum</p>
                    <p className="text-5xl font-display text-[var(--accent-primary)] tracking-wider">
                      {stats?.percent}<span className="text-xl text-[var(--text-muted)]">%</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-display text-[var(--text-primary)] tracking-wide">{stats?.obtained}</p>
                    <p className="text-xs text-[var(--text-muted)]">de {stats?.totalMain}</p>
                  </div>
                </div>
                <ProgressBar value={stats?.obtained || 0} max={stats?.totalMain || 980} size="lg" />
              </div>
            </Card>
            </motion.div>

            {/* Stats Grid */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.1 }}
              className="grid grid-cols-3 gap-3"
            >
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Card variant="interactive" className="p-4 text-center" onClick={() => navigate(`/albums/${albumId}/owned`)}>
                  <p className="text-xl font-display text-[var(--accent-primary)]">{stats?.obtained}</p>
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mt-1">Coladas</p>
                </Card>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Card variant="interactive" className="p-4 text-center" onClick={() => navigate(`/albums/${albumId}/missing`)}>
                  <p className="text-xl font-display text-[var(--accent-danger)]">{stats?.missing}</p>
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mt-1">Faltantes</p>
                </Card>
              </motion.div>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Card variant="interactive" className="p-4 text-center" onClick={() => navigate(`/albums/${albumId}/duplicates`)}>
                  <p className="text-xl font-display text-[var(--accent-warm)]">{stats?.duplicates}</p>
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mt-1">Repetidas</p>
                </Card>
              </motion.div>
            </motion.div>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-3 animate-slide-up stagger-2">
              <button
                onClick={() => navigate(`/albums/${albumId}/checklist`)}
                className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] transition-all active:scale-[0.98] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--accent-primary-dim)] flex items-center justify-center text-[var(--accent-primary)] text-lg shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Checklist</p>
                  <p className="text-xs text-[var(--text-muted)]">Ver todas as figurinhas</p>
                </div>
              </button>

              <button
                onClick={() => navigate(`/albums/${albumId}/sections`)}
                className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] transition-all active:scale-[0.98] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--accent-info-dim)] flex items-center justify-center text-[var(--accent-info)] text-lg shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3v18h18"/><path d="M18.7 8l-5.1 5.2-2.8-2.7L7 14.3"/></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Estatísticas</p>
                  <p className="text-xs text-[var(--text-muted)]">Por seleção e seção</p>
                </div>
              </button>

              <button
                onClick={() => navigate(`/albums/${albumId}/history`)}
                className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] transition-all active:scale-[0.98] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--accent-warm-dim)] flex items-center justify-center text-[var(--accent-warm)] text-lg shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Histórico</p>
                  <p className="text-xs text-[var(--text-muted)]">Últimas alterações</p>
                </div>
              </button>

              <button
                onClick={() => navigate(`/albums/${albumId}/members`)}
                className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] transition-all active:scale-[0.98] text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                <div className="w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-hover)] flex items-center justify-center text-[var(--text-secondary)] text-lg shrink-0">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                </div>
                <div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Membros</p>
                  <p className="text-xs text-[var(--text-muted)]">Gerenciar álbum</p>
                </div>
              </button>
            </div>

            {/* Section Progress */}
            {topSections.length > 0 && (
              <div className="space-y-3 animate-slide-up stagger-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold">Destaques por Seção</p>
                  <button
                    onClick={() => navigate(`/albums/${albumId}/sections`)}
                    className="text-xs text-[var(--accent-primary)] font-semibold hover:text-[var(--accent-primary-hover)] transition-colors px-1.5 py-0.5 rounded-[var(--radius-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                  >
                    Ver todas
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {topSections.map((sec, i) => (
                    <Card key={sec.section} variant="default" className={`p-3 stagger-${Math.min(i + 1, 6)}`}>
                      <p className="text-xs font-medium text-[var(--text-secondary)] truncate">{sec.section}</p>
                      <div className="mt-2">
                        <ProgressBar value={sec.obtained} max={sec.total} size="sm" />
                      </div>
                      <p className="text-xs text-[var(--text-muted)] mt-1.5">{sec.obtained}/{sec.total} · {sec.percent}%</p>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {/* Atividade Recente — botão discreto */}
            {events.length > 0 && (
              <div className="flex justify-center animate-slide-up stagger-4">
                <button
                  onClick={() => navigate(`/albums/${albumId}/history`)}
                  className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent-primary)] transition-colors py-1.5 px-3 rounded-[var(--radius-full)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] focus:outline-none"
                >
                  <div className={['w-5 h-5 rounded-[var(--radius-sm)] flex items-center justify-center', eventIconClass(events[0].type)].join(' ')}>
                    {eventIcon(events[0].type)}
                  </div>
                  <span className="truncate max-w-[200px]">{formatEventText(events[0])}</span>
                  <span className="text-xs text-[var(--text-muted)]">· {timeAgo(events[0].createdAt)}</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6"/></svg>
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <Confetti
        active={showConfetti}
        onComplete={() => setShowConfetti(false)}
      />
    </div>
  )
}
