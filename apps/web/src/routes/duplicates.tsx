import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { filterAlbumStickers, useAlbumStickers, type AlbumSticker } from '../lib/album-store'
import { formatDuplicateList, copyToClipboard } from '../lib/export'
import StickerCard from '../components/ui/sticker-card'
import StickerDetailModal from '../components/ui/sticker-detail-modal'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import Card from '../components/ui/card'
import Button from '../components/ui/button'
import SearchInput from '../components/ui/search-input'
import { StatsPageSkeleton } from '../components/skeletons'
import Toast from '../components/ui/toast'

type Sticker = AlbumSticker

export default function DuplicatesPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const {
    album,
    stickers: allStickers,
    loading,
    pendingIds,
    decrement,
  } = useAlbumStickers(albumId)

  const [search, setSearch] = useState('')
  const deferredSearch = useDeferredValue(search)
  const [toast, setToast] = useState('')
  const [selectedSticker, setSelectedSticker] = useState<Sticker | null>(null)

  const stickers = useMemo(
    () => filterAlbumStickers(allStickers, deferredSearch).filter((sticker) => sticker.quantity >= 2),
    [allStickers, deferredSearch]
  )

  useEffect(() => {
    if (!selectedSticker) return
    const updated = allStickers.find((sticker) => sticker.id === selectedSticker.id)
    setSelectedSticker(updated && updated.quantity >= 2 ? updated : null)
  }, [allStickers, selectedSticker])

  const handleDecrement = async (stickerId: number) => {
    if (pendingIds.has(stickerId)) return
    try {
      await decrement(stickerId)
    } catch (err) {
      console.error('Erro ao decrementar:', err)
      setToast('Erro ao remover figurinha')
      setTimeout(() => setToast(''), 2000)
    }
  }

  const handleCopy = async () => {
    const text = formatDuplicateList(stickers)
    const ok = await copyToClipboard(text)
    setToast(ok ? 'Lista copiada!' : 'Erro ao copiar')
    setTimeout(() => setToast(''), 2000)
  }

  const duplicateCount = stickers.reduce((sum, s) => sum + (s.quantity - 1), 0)

  return (
    <PageShell>
      <PageHeader title="Repetidas" subtitle={album?.name || 'Álbum'} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Stats */}
        <Card variant="elevated" className="p-5 text-center">
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-2">Total de repetidas</p>
          <div className="flex items-baseline justify-center gap-2 mb-1">
            <span className="text-5xl font-display text-[var(--accent-warm)]">{duplicateCount}</span>
          </div>
          <p className="text-xs text-[var(--text-muted)]">{stickers.length} figurinha(s) com repetidas</p>
        </Card>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="primary" className="flex-1" onClick={handleCopy}>
            Copiar Lista
          </Button>
          <Button variant="secondary" onClick={() => navigate(`/albums/${albumId}/owned`)}>Coladas</Button>
          <Button variant="secondary" onClick={() => navigate(`/albums/${albumId}/missing`)}>Faltantes</Button>
        </div>

        {/* Search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar por código ou nome..."
        />

        {/* Results */}
        <p className="text-xs text-[var(--text-muted)]">{loading ? 'Carregando...' : `${stickers.length} figurinha(s) com repetida(s)`}</p>

        {/* Toast */}
        <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />

        {loading && allStickers.length === 0 ? (
          <StatsPageSkeleton />
        ) : stickers.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mx-auto mb-4">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </div>
            <p className="text-sm text-[var(--text-muted)]">Nenhuma repetida ainda.</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">Marque mais figurinhas na checklist para gerar repetidas.</p>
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
                    isUpdating: pendingIds.has(sticker.id),
                  }}
                  onTap={() => setSelectedSticker(sticker)}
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
        onIncrement={() => {}}
        onDecrement={() => selectedSticker && handleDecrement(selectedSticker.id)}
        isUpdating={selectedSticker ? pendingIds.has(selectedSticker.id) : false}
      />

    </PageShell>
  )
}
