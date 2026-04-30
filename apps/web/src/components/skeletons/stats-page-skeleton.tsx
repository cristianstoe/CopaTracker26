import { SkeletonBlock, SkeletonText, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout para páginas de estatísticas: Owned, Missing, Duplicates.
 * Header com número grande + grid de figurinhas.
 */
export default function StatsPageSkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Header stat */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-center space-y-3">
        <SkeletonText width="160px" lines={1} stagger={1} className="mx-auto" />
        <div className="flex items-baseline justify-center gap-2">
          <SkeletonBlock height="3rem" width="80px" stagger={1} className="rounded-[var(--radius-sm)]" />
          <SkeletonBlock height="1.25rem" width="50px" stagger={1} className="rounded-[var(--radius-sm)]" />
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
