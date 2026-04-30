import { ReactNode } from 'react'

interface SectionHeaderProps {
  title: string
  action?: ReactNode
  subtitle?: string
}

export default function SectionHeader({ title, action, subtitle }: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between mb-3">
      <div>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] tracking-wide">{title}</h2>
        {subtitle && <p className="text-xs text-[var(--text-muted)] mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}
