import { getFlagSrc } from '../../lib/flags'

export interface StickerCardData {
  id: number
  code: string
  title: string
  section: string
  quantity: number
  isFoil?: boolean
  isUpdating?: boolean
}

interface StickerCardProps {
  sticker: StickerCardData
  index?: number
  onTap?: () => void
  onQuickAdd?: () => void
  onQuickRemove?: () => void
}

export default function StickerCard({ sticker, index = 0, onTap, onQuickAdd, onQuickRemove }: StickerCardProps) {
  const { code, section, quantity, isFoil, isUpdating } = sticker
  const isMissing = quantity === 0
  const isDuplicate = quantity >= 2
  const duplicateCount = Math.max(quantity - 1, 0)
  const flagSrc = getFlagSrc(code)

  const statusClasses = isMissing
    ? 'bg-[var(--sticker-card-bg-missing)] border-[var(--sticker-card-border-missing)] text-[var(--text-muted)]'
    : isDuplicate
      ? 'bg-[var(--sticker-card-bg-duplicate)] border-[var(--sticker-card-border-duplicate)]'
      : 'bg-[var(--sticker-card-bg-owned)] border-[var(--sticker-card-border-owned)]'

  const codeColor = isMissing
    ? 'text-[var(--text-muted)]'
    : isDuplicate
      ? 'text-[var(--accent-warm)]'
      : 'text-[var(--accent-primary)]'

  const shouldAnimateEntry = index < 48
  const enterDelay = Math.min(index * 16, 320)

  return (
    <div
      className={[
        'relative flex flex-col items-center justify-center rounded-[14px] border p-1.5 min-w-0 w-full',
        'hover:scale-[1.03] hover:-translate-y-0.5 active:scale-[0.94] transition-[transform] duration-150 ease-out',
        shouldAnimateEntry ? 'animate-card-enter' : '',
        isUpdating ? 'opacity-50' : 'opacity-100',
        statusClasses,
        onTap ? 'cursor-pointer' : '',
      ].join(' ')}
      onClick={onTap}
      style={{ aspectRatio: '0.82 / 1', animationDelay: shouldAnimateEntry ? `${enterDelay}ms` : undefined }}
    >
      {/* Foil shimmer overlay */}
      {isFoil && (
        <div className="absolute inset-0 rounded-[14px] pointer-events-none overflow-hidden">
          <div
            className="foil-shimmer-bar"
            style={{ animationDelay: `${index * 2.5}s` }}
          />
        </div>
      )}

      {/* Flag */}
      {flagSrc ? (
        <img
          src={flagSrc}
          alt=""
          loading="lazy"
          className="w-6 h-6 rounded-full object-cover mb-0.5 shrink-0"
          draggable={false}
        />
      ) : (
        <div className="w-6 h-6 rounded-full bg-[var(--bg-hover)] flex items-center justify-center mb-0.5 shrink-0">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/>
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/>
            <path d="M4 22h16"/>
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/>
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/>
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>
          </svg>
        </div>
      )}

      {/* Code */}
      <div className={['text-sm font-display tracking-wider leading-none mb-0.5', codeColor].join(' ')}>
        {code}
      </div>

      {/* Section label */}
      <p className="text-[11px] text-[var(--text-muted)] truncate w-full text-center leading-tight px-0.5">
        {section}
      </p>

      {/* Foil indicator */}
      {isFoil && (
        <div className="absolute top-1 right-1 foil-pulse" style={{ animationDelay: `${index * 0.8}s` }}>
          <span className="text-[11px] text-[var(--accent-warm)]">✦</span>
        </div>
      )}

      {/* Duplicate badge */}
      {isDuplicate && (
        <div className="absolute top-1 left-1 animate-pop" style={{ animationDelay: `${enterDelay + 100}ms` }}>
          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-[4px] rounded-full bg-[var(--accent-warm)] text-[var(--text-inverse)] text-[11px] font-bold leading-none">
            {duplicateCount}
          </span>
        </div>
      )}

      {/* Missing quick add */}
      {isMissing && onQuickAdd && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onQuickAdd()
          }}
          disabled={isUpdating}
          className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center text-xs font-bold shadow-[var(--shadow-sm)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus:outline-none active:scale-75 transition-[colors,transform] duration-150"
        >
          +
        </button>
      )}

      {/* Owned quick actions */}
      {!isMissing && (onQuickAdd || onQuickRemove) && (
        <div className="absolute bottom-1 left-0 right-0 flex items-center justify-center gap-1 px-1">
          {onQuickRemove && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onQuickRemove()
              }}
              disabled={isUpdating}
              className="w-7 h-7 rounded-full bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center text-xs font-bold border border-[var(--border-subtle)] hover:bg-[var(--bg-pressed)] disabled:opacity-30 focus:outline-none active:scale-75 transition-[colors,transform] duration-150"
            >
              −
            </button>
          )}
          <span className="text-[11px] font-bold text-[var(--text-secondary)] min-w-[14px] text-center leading-none">
            {quantity}
          </span>
          {onQuickAdd && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onQuickAdd()
              }}
              disabled={isUpdating}
              className="w-7 h-7 rounded-full bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center text-xs font-bold shadow-[var(--shadow-sm)] hover:bg-[var(--accent-primary-hover)] disabled:opacity-40 focus:outline-none active:scale-75 transition-[colors,transform] duration-150"
            >
              +
            </button>
          )}
        </div>
      )}
    </div>
  )
}
