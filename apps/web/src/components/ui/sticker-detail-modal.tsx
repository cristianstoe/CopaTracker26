import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getFlagSrc, getCountryName } from '../../lib/flags'


export interface StickerDetail {
  id: number
  code: string
  title: string
  section: string
  groupName: string | null
  type: string
  team: string | null
  quantity: number
  isFoil: boolean
  isPromo: boolean
  isBaseAlbum: boolean
  collectionScope: string
}

interface StickerDetailModalProps {
  sticker: StickerDetail | null
  onClose: () => void
  onIncrement: () => void
  onDecrement: () => void
  isUpdating?: boolean
}

export default function StickerDetailModal({ sticker, onClose, onIncrement, onDecrement, isUpdating }: StickerDetailModalProps) {
  const sheetRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (sticker) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [sticker])

  if (!sticker) return null

  const flagSrc = getFlagSrc(sticker.code)
  const countryName = getCountryName(sticker.code)
  const isMissing = sticker.quantity === 0
  const isDuplicate = sticker.quantity >= 2
  const dupCount = Math.max(0, sticker.quantity - 1)

  const statusText = isMissing
    ? 'Faltando'
    : isDuplicate
      ? `${dupCount} repetida${dupCount > 1 ? 's' : ''}`
      : 'Colada'

  const statusColor = isMissing
    ? 'text-[var(--accent-danger)]'
    : isDuplicate
      ? 'text-[var(--accent-warm)]'
      : 'text-[var(--accent-primary)]'

  const statusBg = isMissing
    ? 'bg-[var(--accent-danger-dim)]'
    : isDuplicate
      ? 'bg-[var(--accent-warm-dim)]'
      : 'bg-[var(--accent-primary-dim)]'

  return (
    <AnimatePresence>
      {sticker && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-end justify-center"
        >
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

          {/* Sheet */}
          <motion.div
            ref={sheetRef}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={0.15}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120) onClose()
            }}
            className="relative w-full max-w-md bg-[var(--bg-raised)] rounded-t-[var(--radius-xl)] border-t border-x border-[var(--border-default)] shadow-[var(--shadow-lg)] p-5 pb-8 space-y-5"
          >
            {/* Handle bar */}
            <div className="flex justify-center -mt-1 mb-1">
              <div className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
            </div>

            {/* Header */}
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-16 h-16 rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden">
                {flagSrc ? (
                  <img src={flagSrc} alt={countryName || ''} className="w-10 h-10 rounded-full object-cover" draggable={false} />
                ) : (
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
                    <path d="M4 22h16"/>
                    <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
                    <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
                    <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-display text-[var(--text-primary)] tracking-wide">{sticker.code}</h2>
                  {sticker.isFoil && (
                    <span className="text-xs text-[var(--accent-warm)] font-semibold">✦ Foil</span>
                  )}
                </div>
                <p className="text-sm text-[var(--text-secondary)] mt-0.5 truncate">{sticker.title}</p>
                {countryName && (
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">{countryName}</p>
                )}
              </div>
            </div>

            {/* Status badge */}
            <div className="flex items-center gap-3">
              <span className={['inline-flex items-center px-3 py-1 rounded-full text-xs font-bold', statusBg, statusColor].join(' ')}>
                {statusText}
              </span>
              {sticker.collectionScope === 'OPTIONAL_EXTRA' && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-[var(--accent-info-dim)] text-[var(--accent-info)]">
                  Extra
                </span>
              )}
            </div>

            {/* Details grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1">Seção</p>
                <p className="text-sm text-[var(--text-secondary)] truncate">{sticker.section}</p>
              </div>
              <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1">Tipo</p>
                <p className="text-sm text-[var(--text-secondary)] truncate">{sticker.type}</p>
              </div>
              {sticker.team && (
                <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1">Time</p>
                  <p className="text-sm text-[var(--text-secondary)] truncate">{sticker.team}</p>
                </div>
              )}
              {sticker.groupName && (
                <div className="rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
                  <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-1">Grupo</p>
                  <p className="text-sm text-[var(--text-secondary)] truncate">{sticker.groupName}</p>
                </div>
              )}
            </div>

            {/* Quantity control */}
            <div className="rounded-[var(--radius-xl)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 flex items-center justify-between">
              <button
                onClick={onDecrement}
                disabled={isUpdating || sticker.quantity === 0}
                className="w-12 h-12 rounded-[var(--radius-lg)] bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center text-xl font-bold border border-[var(--border-subtle)] hover:bg-[var(--bg-pressed)] disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none active:scale-[0.85] transition-[colors,transform] duration-150"
              >
                −
              </button>
              <div className="text-center">
                <p
                  key={sticker.quantity}
                  className="text-3xl font-display text-[var(--text-primary)] tracking-wide animate-pop"
                >
                  {sticker.quantity}
                </p>
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mt-0.5">Quantidade</p>
              </div>
              <button
                onClick={onIncrement}
                disabled={isUpdating}
                className="w-12 h-12 rounded-[var(--radius-lg)] bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center text-xl font-bold shadow-[var(--shadow-md)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus:outline-none active:scale-[0.85] transition-[colors,transform] duration-150"
              >
                +
              </button>
            </div>


          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
