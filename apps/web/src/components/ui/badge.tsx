interface BadgeProps {
  children: React.ReactNode
  variant?: 'primary' | 'warm' | 'danger' | 'muted' | 'info'
  size?: 'sm' | 'md'
}

const variants = {
  primary: 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)]',
  warm: 'bg-[var(--accent-warm-dim)] text-[var(--accent-warm)]',
  danger: 'bg-[var(--accent-danger-dim)] text-[var(--accent-danger)]',
  muted: 'bg-[var(--bg-hover)] text-[var(--text-muted)]',
  info: 'bg-[var(--accent-info-dim)] text-[var(--accent-info)]',
}

const sizes = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-2.5 py-1 text-xs',
}

export default function Badge({ children, variant = 'primary', size = 'md' }: BadgeProps) {
  return (
    <span
      className={[
        'inline-flex items-center font-semibold rounded-[var(--radius-sm)] tracking-wide uppercase',
        variants[variant],
        sizes[size],
      ].join(' ')}
    >
      {children}
    </span>
  )
}
