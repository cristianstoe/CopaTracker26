import { SkeletonBlock, SkeletonText, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout da página de History — lista de eventos.
 */
export default function HistorySkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-3">
      {Array.from({ length: 10 }).map((_, i) => {
        const stagger = Math.min(1 + Math.floor(i / 2), 6)
        return (
          <div
            key={i}
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
          >
            <SkeletonCircle size="32px" stagger={stagger} />
            <div className="flex-1 space-y-1.5 min-w-0">
              <SkeletonText width="70%" lines={1} stagger={stagger} />
              <SkeletonBlock height="12px" width="40px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
            </div>
          </div>
        )
      })}
    </div>
  )
}
