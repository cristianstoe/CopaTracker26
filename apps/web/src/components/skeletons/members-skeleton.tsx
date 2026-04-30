import { SkeletonBlock, SkeletonText, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout da página de Members — lista de membros + invite code.
 */
export default function MembersSkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-4 space-y-4">
      {/* Invite code card */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3">
        <SkeletonText width="140px" lines={1} stagger={1} />
        <div className="flex items-center gap-2">
          <div className="flex-1 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-base)] p-2">
            <SkeletonBlock height="1rem" width="80%" stagger={1} className="rounded-[var(--radius-sm)]" />
          </div>
          <SkeletonBlock height="36px" width="36px" stagger={1} className="rounded-[var(--radius-md)]" />
        </div>
      </div>

      {/* Members list */}
      <SkeletonText width="80px" lines={1} stagger={2} />

      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => {
          const stagger = Math.min(2 + i, 6)
          return (
            <div
              key={i}
              className="flex items-center justify-between rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
            >
              <div className="flex items-center gap-3">
                <SkeletonCircle size="36px" stagger={stagger} />
                <div className="space-y-1.5">
                  <SkeletonText width="100px" lines={1} stagger={stagger} />
                  <SkeletonBlock height="12px" width="60px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
                </div>
              </div>
              <SkeletonBlock height="24px" width="50px" stagger={stagger} className="rounded-[var(--radius-sm)]" />
            </div>
          )
        })}
      </div>
    </div>
  )
}
