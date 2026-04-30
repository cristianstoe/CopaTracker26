import { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
  variant?: 'default' | 'elevated' | 'interactive'
  onClick?: () => void
}

const variantClasses = {
  default: 'bg-[var(--bg-surface)] border border-[var(--border-subtle)]',
  elevated: 'bg-[var(--bg-raised)] border border-[var(--border-default)] shadow-[var(--shadow-md)]',
  interactive: 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-default)] cursor-pointer transition-all duration-[var(--duration-fast)] active:scale-[0.98]',
}

export default function Card({ children, className = '', variant = 'default', onClick }: CardProps) {
  return (
    <div
      onClick={onClick}
      className={[
        'rounded-[var(--radius-lg)] overflow-hidden',
        variantClasses[variant],
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}
