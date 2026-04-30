import { useEffect, useState, useCallback, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { albumApi, stickerApi } from '../lib/api'
import StickerCard from '../components/ui/sticker-card'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import SearchInput from '../components/ui/search-input'
import { ChecklistSkeleton } from '../components/skeletons'
import Toast from '../components/ui/toast'
import { haptic } from '../lib/haptic'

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

const statusOptions = [
  { key: 'all', label: 'Todas' },
  { key: 'missing', label: 'Faltantes', badge: 'danger' as const },
  { key: 'owned', label: 'Coladas', badge: 'primary' as const },
  { key: 'duplicate', label: 'Repetidas', badge: 'warm' as const },
]

export default function ChecklistPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [albumName, setAlbumName] = useState('')
  const [allStickers, setAllStickers] = useState<Sticker[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'missing' | 'owned' | 'duplicate'>('all')
  const [updating, setUpdating] = useState<Set<number>>(new Set())
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)
  const [toast, setToast] = useState('')

  const fetchStickers = useCallback(async () => {
    if (!albumId || isNaN(albumId)) return
    setLoading(true)
    try {
      const albumRes = await albumApi.get(albumId)
      setAlbumName(albumRes.album?.name || 'Álbum')

      const params: any = { status: 'all' }
      if (search.trim()) params.search = search.trim()

      const res = await stickerApi.list(albumId, params)
      setAllStickers(res.stickers || [])
    } catch (err) {
      console.error('Erro ao carregar checklist:', err)
    } finally {
      setLoading(false)
    }
  }, [albumId, search])

  useEffect(() => {
    if (!user) return
    fetchStickers()
  }, [user, fetchStickers])

  const handleIncrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    setUpdating((prev) => new Set(prev).add(stickerId))
    try {
      await stickerApi.increment(albumId, stickerId)
      haptic('light')
      setAllStickers((prev) =>
        prev.map((s) =>
          s.id === stickerId ? { ...s, quantity: s.quantity + 1, isMissing: false } : s
        )
      )
      if (selectedSticker?.id === stickerId) {
        setSelectedSticker((prev) => prev ? { ...prev, quantity: prev.quantity + 1 } : null)
      }
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      setToast('Erro ao adicionar figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => {
        const next = new Set(prev)
        next.delete(stickerId)
        return next
      })
    }
  }

  const handleDecrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    setUpdating((prev) => new Set(prev).add(stickerId))
    try {
      await stickerApi.decrement(albumId, stickerId)
      haptic('light')
      setAllStickers((prev) =>
        prev.map((s) =>
          s.id === stickerId
            ? { ...s, quantity: Math.max(0, s.quantity - 1), isMissing: Math.max(0, s.quantity - 1) === 0 }
            : s
        )
      )
      if (selectedSticker?.id === stickerId) {
        setSelectedSticker((prev) => prev ? { ...prev, quantity: Math.max(0, prev.quantity - 1) } : null)
      }
    } catch (err) {
      console.error('Erro ao decrementar:', err)
      setToast('Erro ao remover figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => {
        const next = new Set(prev)
        next.delete(stickerId)
        return next
      })
    }
  }

  const statusCounts = useMemo(() => ({
    all: allStickers.length,
    missing: allStickers.filter((s) => s.quantity === 0).length,
    owned: allStickers.filter((s) => s.quantity >= 1).length,
    duplicate: allStickers.filter((s) => s.quantity >= 2).length,
  }), [allStickers])

  const stickers = useMemo(() => {
    if (status === 'all') return allStickers
    if (status === 'missing') return allStickers.filter((s) => s.quantity === 0)
    if (status === 'owned') return allStickers.filter((s) => s.quantity >= 1)
    if (status === 'duplicate') return allStickers.filter((s) => s.quantity >= 2)
    return allStickers
  }, [allStickers, status])

  return (
    <PageShell>
      <PageHeader title={albumName} subtitle="Checklist" backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por código ou nome..."
        />

        {/* Status filters */}
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {statusOptions.map((s) => (
            <button
              key={s.key}
              onClick={() => setStatus(s.key as any)}
              className={[
                'flex-shrink-0 rounded-[var(--radius-full)] px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40',
                status === s.key
                  ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-default)] shadow-[var(--shadow-sm)]'
                  : 'bg-transparent text-[var(--text-muted)] border border-transparent hover:text-[var(--text-secondary)]',
              ].join(' ')}
            >
              {s.label}
              <span className="ml-1.5 text-[var(--text-muted)]">({statusCounts[s.key as keyof typeof statusCounts]})</span>
            </button>
          ))}
        </div>

        {/* Results count */}
        <div className="flex items-center justify-between">
          <p className="text-xs text-[var(--text-muted)]">
            {loading ? 'Carregando...' : `${stickers.length} figurinha(s)`}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/albums/${albumId}/missing`)}
              className="text-xs text-[var(--accent-danger)] font-semibold hover:underline"
            >
              Faltantes
            </button>
            <button
              onClick={() => navigate(`/albums/${albumId}/duplicates`)}
              className="text-xs text-[var(--accent-warm)] font-semibold hover:underline"
            >
              Repetidas
            </button>
          </div>
        </div>

        {/* Sticker Grid */}
        {loading ? (
          <ChecklistSkeleton />
        ) : stickers.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                <circle cx="11" cy="11" r="8"/>
                <line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)]">Nenhuma figurinha encontrada.</p>
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <div className="sticker-grid">
              {stickers.map((sticker, i) => (
                <StickerCard
                  key={sticker.id}
                  index={i}
                  sticker={{
                    id: sticker.id,
                    code: sticker.code,
                    title: sticker.title,
                    section: sticker.section,
                    quantity: sticker.quantity,
                    isFoil: sticker.isFoil,
                    isUpdating: updating.has(sticker.id),
                  }}
                  onTap={() => setSelectedSticker(sticker)}
                  onQuickAdd={() => handleIncrement(sticker.id)}
                  onQuickRemove={() => handleDecrement(sticker.id)}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      <StickerDetailModal
        sticker={selectedSticker}
        onClose={() => setSelectedSticker(null)}
        onIncrement={() => selectedSticker && handleIncrement(selectedSticker.id)}
        onDecrement={() => selectedSticker && handleDecrement(selectedSticker.id)}
        isUpdating={selectedSticker ? updating.has(selectedSticker.id) : false}
      />

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </PageShell>
  )
}
