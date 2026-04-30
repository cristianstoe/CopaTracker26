interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  label?: string
}

const sizeMap = {
  sm: 'w-5 h-5',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
}

export default function LoadingSpinner({ size = 'md', label }: LoadingSpinnerProps) {
  return (
    <div className="flex flex-col items-center gap-3" role="status">
      <div
        className={[
          'rounded-full border-2 border-[var(--border-default)] border-t-[var(--accent-primary)] animate-spin',
          sizeMap[size],
        ].join(' ')}
        aria-hidden="true"
      />
      {label && <p className="text-sm text-[var(--text-muted)]">{label}</p>}
    </div>
  )
}
