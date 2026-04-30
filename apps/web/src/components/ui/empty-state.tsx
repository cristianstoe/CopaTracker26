import { ReactNode } from 'react'

interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}

export default function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      {icon && (
        <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mb-4 text-[var(--text-muted)]">
          {typeof icon === 'string' ? <span className="text-2xl">{icon}</span> : icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--text-secondary)] mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-[var(--text-muted)] max-w-[240px] leading-relaxed mb-5">{description}</p>
      )}
      {action}
    </div>
  )
}
