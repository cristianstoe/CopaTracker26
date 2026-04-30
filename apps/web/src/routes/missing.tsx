import { useEffect, useState, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { albumApi, stickerApi } from '../lib/api'
import { formatMissingList, copyToClipboard } from '../lib/export'
import StickerCard from '../components/ui/sticker-card'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import ProgressBar from '../components/ui/progress-bar'
import Card from '../components/ui/card'
import Button from '../components/ui/button'
import SearchInput from '../components/ui/search-input'
import { StatsPageSkeleton } from '../components/skeletons'
import Toast from '../components/ui/toast'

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

export default function MissingPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [albumName, setAlbumName] = useState('')
  const [stickers, setStickers] = useState<Sticker[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [updating, setUpdating] = useState<Set<number>>(new Set())
  const [toast, setToast] = useState('')
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)

  const fetchStickers = useCallback(async () => {
    if (!albumId || isNaN(albumId)) return
    setLoading(true)
    try {
      const albumRes = await albumApi.get(albumId)
      setAlbumName(albumRes.album?.name || 'Álbum')

      const params: any = { status: 'missing' }
      if (search.trim()) params.search = search.trim()

      const res = await stickerApi.list(albumId, params)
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

  const handleIncrement = async (stickerId: number) => {
    if (updating.has(stickerId)) return
    setUpdating((prev) => new Set(prev).add(stickerId))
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
    } finally {
      setUpdating((prev) => { const n = new Set(prev); n.delete(stickerId); return n })
    }
  }

  const handleCopy = async () => {
    const text = formatMissingList(albumName, stickers)
    const ok = await copyToClipboard(text)
    setToast(ok ? 'Lista copiada!' : 'Erro ao copiar')
    setTimeout(() => setToast(''), 2000)
  }

  const totalMain = 980
  const missingCount = stickers.length

  return (
    <PageShell>
      <PageHeader title="Faltantes" subtitle={albumName} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Stats */}
        <Card variant="elevated" className="p-5 text-center">
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-2">Faltando no álbum</p>
          <div className="flex items-baseline justify-center gap-2 mb-3">
            <span className="text-5xl font-display text-[var(--accent-danger)]">{missingCount}</span>
            <span className="text-lg text-[var(--text-muted)] font-display">/ {totalMain}</span>
          </div>
          <ProgressBar value={totalMain - missingCount} max={totalMain} size="md" showLabel variant="danger" />
        </Card>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" onClick={handleCopy}>
            Copiar Lista
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/albums/${albumId}/owned`)}>Coladas</Button>
          <Button variant="secondary" onClick={() => navigate(`/albums/${albumId}/duplicates`)}>Repetidas</Button>
        </div>

        {/* Search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por código ou nome..."
        />

        {/* Results */}
        <p className="text-xs text-[var(--text-muted)]">{loading ? 'Carregando...' : `${stickers.length} faltante(s)`}</p>

        {/* Toast */}
        <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />

        {loading ? (
          <StatsPageSkeleton />
        ) : stickers.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--accent-primary-dim)] border border-[var(--accent-primary)]/20 flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--accent-primary)]">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)] font-semibold">Álbum completo!</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Você não tem nenhuma figurinha faltante.</p>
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
        onDecrement={() => {}}
        isUpdating={selectedSticker ? updating.has(selectedSticker.id) : false}
      />

    </PageShell>
  )
}
