import Badge from './badge'

interface StickerRowProps {
  code: string
  title: string
  section: string
  quantity: number
  isFoil?: boolean
  isUpdating?: boolean
  variant?: 'checklist' | 'owned' | 'missing' | 'duplicate'
  onIncrement?: () => void
  onDecrement?: () => void
}

export default function StickerRow({
  code,
  title,
  section,
  quantity,
  isFoil = false,
  isUpdating = false,
  variant = 'checklist',
  onIncrement,
  onDecrement,
}: StickerRowProps) {
  const isMissing = quantity === 0
  const hasDuplicate = quantity >= 2
  const dupCount = quantity - 1

  const statusConfig = {
    checklist: {
      codeBg: isMissing ? 'bg-[var(--bg-hover)] text-[var(--text-muted)]' : 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]',
      rowBg: isMissing ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-raised)]',
      border: isMissing ? 'border-[var(--border-subtle)]' : 'border-[var(--accent-primary)]/10',
    },
    owned: {
      codeBg: 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]',
      rowBg: 'bg-[var(--bg-raised)]',
      border: 'border-[var(--accent-primary)]/10',
    },
    missing: {
      codeBg: 'bg-[var(--accent-danger-dim)] text-[var(--accent-danger)]',
      rowBg: 'bg-[var(--bg-surface)]',
      border: 'border-[var(--border-subtle)]',
    },
    duplicate: {
      codeBg: 'bg-[var(--accent-warm-dim)] text-[var(--accent-warm)]',
      rowBg: 'bg-[var(--bg-raised)]',
      border: 'border-[var(--accent-warm)]/10',
    },
  }

  const cfg = statusConfig[variant]

  return (
    <div
      className={[
        'rounded-[var(--radius-md)] border p-3 transition-opacity',
        isUpdating ? 'opacity-50' : 'opacity-100',
        cfg.rowBg,
        cfg.border,
      ].join(' ')}
    >
      <div className="flex items-center gap-3">
        {/* Code badge */}
        <div
          className={[
            'flex-shrink-0 w-[52px] h-[52px] rounded-[var(--radius-md)] flex items-center justify-center text-sm font-bold font-display tracking-wider',
            cfg.codeBg,
          ].join(' ')}
        >
          {code}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-[var(--text-primary)] truncate leading-tight">
            {title}
            {isFoil && (
              <span className="ml-1.5 text-[var(--accent-warm)] text-xs">✦ Foil</span>
            )}
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">{section}</p>
          {variant === 'duplicate' && (
            <Badge variant="warm" size="sm">{dupCount} repetida{dupCount > 1 ? 's' : ''}</Badge>
          )}
          {variant === 'owned' && hasDuplicate && (
            <Badge variant="warm" size="sm">+{dupCount} repetida{dupCount > 1 ? 's' : ''}</Badge>
          )}
        </div>

        {/* Actions */}
        {variant === 'missing' && onIncrement && (
          <button
            onClick={onIncrement}
            disabled={isUpdating}
            className="flex-shrink-0 w-10 h-10 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center text-lg font-bold shadow-[var(--shadow-md)] hover:bg-[var(--accent-primary-hover)] active:scale-90 transition-all disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
          >
            +
          </button>
        )}

        {variant === 'duplicate' && onDecrement && (
          <button
            onClick={onDecrement}
            disabled={isUpdating}
            className="flex-shrink-0 w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center text-lg font-bold border border-[var(--border-default)] hover:bg-[var(--accent-danger-dim)] hover:text-[var(--accent-danger)] hover:border-[var(--accent-danger)]/20 active:scale-90 transition-all disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-danger)]/40"
          >
            −
          </button>
        )}

        {(variant === 'checklist' || variant === 'owned') && (
          <div className="flex items-center gap-1 flex-shrink-0">
            {onDecrement && (
              <button
                onClick={onDecrement}
                disabled={isUpdating || quantity === 0}
                className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--bg-hover)] text-[var(--text-secondary)] flex items-center justify-center text-base font-bold border border-[var(--border-subtle)] hover:bg-[var(--bg-pressed)] active:scale-90 transition-all disabled:opacity-30 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                −
              </button>
            )}
            <span
              className={[
                'w-8 text-center text-sm font-bold font-display',
                isMissing ? 'text-[var(--text-muted)]' : 'text-[var(--accent-primary)]',
              ].join(' ')}
            >
              {quantity}
            </span>
            {onIncrement && (
              <button
                onClick={onIncrement}
                disabled={isUpdating}
                className="w-9 h-9 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] text-[var(--text-inverse)] flex items-center justify-center text-base font-bold shadow-[var(--shadow-sm)] hover:bg-[var(--accent-primary-hover)] active:scale-90 transition-all disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
              >
                +
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
