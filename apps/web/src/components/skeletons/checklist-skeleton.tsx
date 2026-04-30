import { SkeletonBlock, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout do Checklist — espelha a estrutura exata.
 * Search → Status Filters → Results count → Sticker Grid
 */
export default function ChecklistSkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Search Input */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 flex items-center gap-2">
        <SkeletonBlock height="16px" width="16px" stagger={1} className="rounded-[var(--radius-sm)]" />
        <SkeletonBlock height="16px" width="60%" stagger={1} className="rounded-[var(--radius-sm)]" />
      </div>

      {/* Status Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {[1, 2, 3, 4].map((stagger) => (
          <div
            key={stagger}
            className="flex-shrink-0 rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-1.5 flex items-center gap-1.5"
          >
            <SkeletonBlock height="12px" width="40px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
            <SkeletonBlock height="12px" width="24px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
          </div>
        ))}
      </div>

      {/* Results count + links */}
      <div className="flex items-center justify-between">
        <SkeletonBlock height="16px" width="100px" stagger={2} className="rounded-[var(--radius-sm)]" />
        <div className="flex gap-2">
          <SkeletonBlock height="12px" width="50px" stagger={2} className="rounded-[var(--radius-sm)]" />
          <SkeletonBlock height="12px" width="50px" stagger={2} className="rounded-[var(--radius-sm)]" />
        </div>
      </div>

      {/* Sticker Grid */}
      <div className="sticker-grid">
        {Array.from({ length: 12 }).map((_, i) => {
          const stagger = Math.min(2 + Math.floor(i / 3), 6)
          return (
            <div
              key={i}
              className="relative flex flex-col items-center justify-center rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 min-w-0 w-full"
              style={{ aspectRatio: '0.82 / 1' }}
            >
              <SkeletonCircle size="24px" stagger={stagger} />
              <SkeletonBlock height="1rem" width="70%" stagger={stagger} className="rounded-[var(--radius-sm)] mt-1" />
              <SkeletonBlock height="9px" width="80%" stagger={stagger} className="rounded-[var(--radius-sm)] mt-0.5" />
            </div>
          )
        })}
      </div>
    </div>
  )
}
