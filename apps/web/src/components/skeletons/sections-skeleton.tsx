import { SkeletonBlock, SkeletonText, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout da página de Sections — espelha a estrutura exata.
 * Search → Tabs → Grid 2-col de cards
 */
export default function SectionsSkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Search Input */}
      <div className="rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 flex items-center gap-2">
        <SkeletonBlock height="16px" width="16px" stagger={1} className="rounded-[var(--radius-sm)]" />
        <SkeletonBlock height="16px" width="60%" stagger={1} className="rounded-[var(--radius-sm)]" />
      </div>

      {/* Tabs */}
      <div className="flex rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1">
        {[1, 2].map((stagger) => (
          <div key={stagger} className="flex-1 py-2 flex justify-center">
            <SkeletonBlock height="16px" width="80px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
          </div>
        ))}
      </div>

      {/* Results count */}
      <SkeletonBlock height="16px" width="80px" stagger={2} className="rounded-[var(--radius-sm)]" />

      {/* Grid de cards 2-col */}
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 8 }).map((_, i) => {
          const stagger = Math.min(2 + Math.floor(i / 2), 6)
          return (
            <div
              key={i}
              className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 space-y-2.5"
            >
              <div className="flex items-center gap-3">
                <SkeletonCircle size="40px" stagger={stagger} />
                <div className="flex-1 space-y-1.5">
                  <SkeletonText width="80%" lines={1} stagger={stagger} />
                  <SkeletonBlock height="6px" width="100%" stagger={stagger} className="rounded-[var(--radius-full)]" />
                </div>
                <SkeletonBlock height="1.5rem" width="36px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
              </div>
              <div className="flex items-center gap-2">
                <SkeletonText width="50px" lines={1} stagger={stagger} />
                <SkeletonBlock height="12px" width="40px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
