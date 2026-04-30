interface ProgressBarProps {
  value: number
  max?: number
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  variant?: 'primary' | 'warm' | 'danger'
}

const sizeClasses = {
  sm: 'h-1.5',
  md: 'h-2.5',
  lg: 'h-4',
}

const barVariants = {
  primary: 'bg-[var(--accent-primary)]',
  warm: 'bg-[var(--accent-warm)]',
  danger: 'bg-[var(--accent-danger)]',
}

export default function ProgressBar({
  value,
  max = 100,
  size = 'md',
  showLabel = false,
  variant = 'primary',
}: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, Math.round((value / max) * 100)))

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs text-[var(--text-muted)] font-medium">{value} de {max}</span>
          <span className="text-xs font-bold text-[var(--text-secondary)]">{percent}%</span>
        </div>
      )}
      <div
        className={[
          'w-full bg-[var(--bg-hover)] rounded-[var(--radius-full)] overflow-hidden',
          sizeClasses[size],
        ].join(' ')}
      >
        <div
          className={[
            'h-full rounded-[var(--radius-full)] transition-all duration-700',
            barVariants[variant],
          ].join(' ')}
          style={{ width: `${percent}%`, transitionTimingFunction: 'var(--ease-out)' }}
        />
      </div>
    </div>
  )
}
