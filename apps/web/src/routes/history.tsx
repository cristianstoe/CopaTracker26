import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { albumApi, eventsApi } from '../lib/api'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import { HistorySkeleton } from '../components/skeletons'

interface AlbumEvent {
  id: number
  type: string
  userName: string | null
  payload: Record<string, any> | null
  createdAt: string
}

export default function HistoryPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const { user } = useAuth()

  const [albumName, setAlbumName] = useState('')
  const [events, setEvents] = useState<AlbumEvent[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user || !albumId || isNaN(albumId)) return
    setLoading(true)
    Promise.all([
      albumApi.get(albumId).then((r) => setAlbumName(r.album?.name || 'Álbum')),
      eventsApi.list(albumId, { limit: 50 }).then((r) => setEvents(r.events || [])),
    ])
      .catch((err) => console.error('Erro ao carregar histórico:', err))
      .finally(() => setLoading(false))
  }, [user, albumId])

  if (!user) {
    return (
      <PageShell>
        <PageHeader title="Histórico" subtitle="Álbum" backTo={`/albums/${albumId}/dashboard`} />
        <HistorySkeleton />
      </PageShell>
    )
  }

  function formatEventText(event: AlbumEvent): string {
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
        return `Álbum "${p?.name || albumName}" criado`
      case 'album_updated':
        return `Álbum atualizado`
      default:
        return `${actor} realizou uma ação`
    }
  }

  function formatDetail(event: AlbumEvent): string {
    const p = event.payload
    if ((event.type === 'sticker_added' || event.type === 'sticker_removed') && p?.quantityBefore !== undefined && p?.quantityAfter !== undefined) {
      return `${p.quantityBefore} → ${p.quantityAfter}`
    }
    return ''
  }

  function formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  function timeAgo(dateStr: string): string {
    const diffMin = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000)
    if (diffMin < 1) return 'agora'
    if (diffMin < 60) return `${diffMin}min`
    const diffH = Math.floor(diffMin / 60)
    if (diffH < 24) return `${diffH}h`
    return `${Math.floor(diffH / 24)}d`
  }

  function getDateLabel(dateStr: string): string {
    const date = new Date(dateStr)
    const now = new Date()
    const isSameDay = (a: Date, b: Date) =>
      a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()
    const yesterday = new Date(now)
    yesterday.setDate(yesterday.getDate() - 1)

    if (isSameDay(date, now)) return 'Hoje'
    if (isSameDay(date, yesterday)) return 'Ontem'

    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
    if (diffDays < 7) return 'Esta semana'
    if (diffDays < 30) return 'Este mês'

    return date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  }

  const eventConfig: Record<string, { icon: React.ReactNode; style: string }> = {
    sticker_added: { icon: <span className="text-sm">+</span>, style: 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]' },
    sticker_removed: { icon: <span className="text-sm">−</span>, style: 'bg-[var(--accent-danger-dim)] text-[var(--accent-danger)]' },
    member_joined: {
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
        </svg>
      ),
      style: 'bg-[var(--accent-info-dim)] text-[var(--accent-info)]',
    },
    member_left: {
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
          <circle cx="12" cy="7" r="4"/>
          <line x1="16" y1="11" x2="22" y2="5"/>
          <line x1="22" y1="11" x2="16" y2="5"/>
        </svg>
      ),
      style: 'bg-[var(--accent-warm-dim)] text-[var(--accent-warm)]',
    },
    album_created: {
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
      ),
      style: 'bg-[var(--bg-hover)] text-[var(--text-secondary)]',
    },
  }

  return (
    <PageShell>
      <PageHeader title="Histórico" subtitle={albumName} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-2">
        {loading ? (
          <HistorySkeleton />
        ) : events.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)]">Nenhum evento registrado ainda.</p>
          </div>
        ) : (
          (() => {
            let lastLabel = ''
            return events.map((event, i) => {
              const cfg = eventConfig[event.type] || { icon: <span className="text-xs">•</span>, style: 'bg-[var(--bg-hover)] text-[var(--text-muted)]' }
              const detail = formatDetail(event)
              const label = getDateLabel(event.createdAt)
              const showDivider = label !== lastLabel
              lastLabel = label
              return (
                <div key={event.id}>
                  {showDivider && (
                    <div className="flex items-center gap-3 my-4">
                      <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                      <span className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider font-semibold">{label}</span>
                      <div className="flex-1 h-px bg-[var(--border-subtle)]" />
                    </div>
                  )}
                  <div className={`flex items-start gap-3 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3 animate-slide-up stagger-${Math.min((i % 6) + 1, 6)}`}>
                    <div className={['flex-shrink-0 w-8 h-8 rounded-[var(--radius-sm)] flex items-center justify-center', cfg.style].join(' ')}>
                      {cfg.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-[var(--text-secondary)]">{formatEventText(event)}</p>
                      {detail && <p className="text-xs text-[var(--text-muted)] mt-0.5">Quantidade: {detail}</p>}
                      <p className="text-xs text-[var(--text-muted)] mt-1">{formatDate(event.createdAt)} · {timeAgo(event.createdAt)}</p>
                    </div>
                  </div>
                </div>
              )
            })
          })()
        )}
      </div>

    </PageShell>
  )
}
