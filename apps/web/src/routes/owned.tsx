import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { stickerApi } from '../lib/api'
import StickerCard from '../components/ui/sticker-card'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import ProgressBar from '../components/ui/progress-bar'
import Card from '../components/ui/card'
import SearchInput from '../components/ui/search-input'
import { StatsPageSkeleton } from '../components/skeletons'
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

export default function OwnedPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [albumName, setAlbumName] = useState('')
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [updating, setUpdating] = useState<Set<number>>(new Set())
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)
  const [toast, setToast] = useState('')

  const fetchStickers = useCallback(async () => {
    if (!albumId || isNaN(albumId)) return
    setLoading(true)
    try {
      const params: any = { status: 'owned' }
      if (search.trim()) params.search = search.trim()

      const res = await stickerApi.list(albumId, params)
      setAlbumName(res.album?.name || 'Álbum')
      setStickers(res.stickers || [])
    } catch (err) {
      console.error('Erro ao carregar coladas:', err)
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
    let previousSticker: Sticker | null = null
    let previousSelected = selectedSticker
    setUpdating((prev) => new Set(prev).add(stickerId))
    setStickers((prev) => prev.map((s) => {
      if (s.id !== stickerId) return s
      previousSticker = s
      return { ...s, quantity: s.quantity + 1, isMissing: false }
    }))
    if (selectedSticker?.id === stickerId) {
      setSelectedSticker((prev) => prev ? { ...prev, quantity: prev.quantity + 1, isMissing: false } : null)
    }
    try {
      const res = await stickerApi.increment(albumId, stickerId)
      haptic('light')
      setStickers((prev) => prev.map((s) => (s.id === stickerId ? { ...s, quantity: res.quantity, isMissing: res.quantity === 0 } : s)))
      if (selectedSticker?.id === stickerId) {
        setSelectedSticker((prev) => prev ? { ...prev, quantity: res.quantity, isMissing: res.quantity === 0 } : null)
      }
    } catch (err) {
      console.error('Erro ao incrementar:', err)
      if (previousSticker) {
        setStickers((prev) => prev.map((s) => (s.id === stickerId ? previousSticker! : s)))
      }
      setSelectedSticker(previousSelected)
      setToast('Erro ao adicionar figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  const handleDecrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    let previousSticker: Sticker | null = null
    let previousSelected = selectedSticker
    setUpdating((prev) => new Set(prev).add(stickerId))
    setStickers((prev) =>
      prev
        .map((s) => {
          if (s.id !== stickerId) return s
          previousSticker = s
          const quantity = Math.max(0, s.quantity - 1)
          return { ...s, quantity, isMissing: quantity === 0 }
        })
        .filter((s) => s.quantity > 0)
    )
    if (selectedSticker?.id === stickerId) {
      setSelectedSticker((prev) => {
        if (!prev) return null
        const quantity = Math.max(0, prev.quantity - 1)
        return quantity > 0 ? { ...prev, quantity, isMissing: false } : null
      })
    }
    try {
      const res = await stickerApi.decrement(albumId, stickerId)
      haptic('light')
      setStickers((prev) => {
        if (res.quantity === 0) {
          return prev.filter((s) => s.id !== stickerId)
        }
        return prev.map((s) => (s.id === stickerId ? { ...s, quantity: res.quantity, isMissing: false } : s))
      })
      if (selectedSticker?.id === stickerId) {
        setSelectedSticker((prev) => prev ? (res.quantity > 0 ? { ...prev, quantity: res.quantity, isMissing: false } : null) : null)
      }
    } catch (err) {
      console.error('Erro ao decrementar:', err)
      if (previousSticker) {
        setStickers((prev) => {
          const without = prev.filter((s) => s.id !== stickerId)
          return [...without, previousSticker!].sort((a, b) => a.sortOrder - b.sortOrder)
        })
      }
      setSelectedSticker(previousSelected)
      setToast('Erro ao remover figurinha')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  const totalMain = 980
  const ownedCount = stickers.length

  return (
    <PageShell>
      <PageHeader title="Coladas" subtitle={albumName} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Stats */}
        <Card variant="elevated" className="p-5 text-center">
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-2">Figurinhas no álbum</p>
          <div className="flex items-baseline justify-center gap-2 mb-3">
            <span className="text-5xl font-display text-[var(--accent-primary)]">{ownedCount}</span>
            <span className="text-lg text-[var(--text-muted)] font-display">/ {totalMain}</span>
          </div>
          <ProgressBar value={ownedCount} max={totalMain} size="md" showLabel />
        </Card>

        {/* Search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por código ou nome..."
        />

        {/* Quick nav */}
        <div className="flex gap-2">
          <button onClick={() => navigate(`/albums/${albumId}/missing`)} className="flex-1 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)] transition-all text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40">Faltantes</button>
          <button onClick={() => navigate(`/albums/${albumId}/duplicates`)} className="flex-1 rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-secondary)] transition-all text-center font-medium focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40">Repetidas</button>
        </div>

        {/* Results */}
        <p className="text-xs text-[var(--text-muted)]">{loading ? 'Carregando...' : `${stickers.length} colada(s)`}</p>

        {loading ? (
          <StatsPageSkeleton />
        ) : stickers.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)]">Nenhuma figurinha colada ainda.</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Use a checklist para marcar suas figurinhas.</p>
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
