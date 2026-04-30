import { SkeletonBlock, SkeletonText, SkeletonCircle } from './skeleton-base'

/**
 * Ghost layout do Dashboard — espelha a estrutura exata do conteúdo real.
 * Hero → Stats Grid → Quick Actions → Section Progress → Atividade Recente
 */
export default function DashboardSkeleton() {
  return (
    <div className="max-w-md mx-auto px-4 py-5 space-y-6">
      {/* Hero Progress Card */}
      <div className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 relative overflow-hidden">
        <div className="flex items-end justify-between mb-4">
          <div className="space-y-2">
            <SkeletonText width="120px" lines={1} stagger={1} />
            <SkeletonBlock height="3rem" width="100px" stagger={1} className="rounded-[var(--radius-sm)]" />
          </div>
          <div className="text-right space-y-2">
            <SkeletonBlock height="1.75rem" width="60px" stagger={1} className="rounded-[var(--radius-sm)] ml-auto" />
            <SkeletonText width="50px" lines={1} stagger={1} />
          </div>
        </div>
        <SkeletonBlock height="10px" width="100%" stagger={1} className="rounded-[var(--radius-full)]" />
      </div>

      {/* Stats Grid — 3 colunas */}
      <div className="grid grid-cols-3 gap-3">
        {[2, 3, 4].map((stagger) => (
          <div
            key={stagger}
            className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-center space-y-2"
          >
            <SkeletonBlock height="1.75rem" width="40px" stagger={stagger} className="rounded-[var(--radius-sm)] mx-auto" />
            <SkeletonText width="50px" lines={1} stagger={stagger} />
          </div>
        ))}
      </div>

      {/* Quick Actions — 2x2 grid */}
      <div className="grid grid-cols-2 gap-3">
        {[3, 4, 5, 6].map((stagger, i) => (
          <div
            key={i}
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
          >
            <SkeletonCircle size="40px" stagger={stagger} />
            <div className="flex-1 space-y-1.5">
              <SkeletonText width="60px" lines={1} stagger={stagger} />
              <SkeletonText width="80px" lines={1} stagger={stagger} />
            </div>
          </div>
        ))}
      </div>

      {/* Section Progress */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <SkeletonText width="140px" lines={1} stagger={2} />
          <SkeletonBlock height="16px" width="50px" stagger={2} className="rounded-[var(--radius-sm)]" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {[2, 3, 4, 5].map((stagger, i) => (
            <div
              key={i}
              className="rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 space-y-2"
            >
              <SkeletonText width="70%" lines={1} stagger={stagger} />
              <SkeletonBlock height="6px" width="100%" stagger={stagger} className="rounded-[var(--radius-full)]" />
              <SkeletonText width="50px" lines={1} stagger={stagger} />
            </div>
          ))}
        </div>
      </div>

      {/* Atividade Recente */}
      <div className="flex justify-center">
        <div className="flex items-center gap-1.5 rounded-[var(--radius-full)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1.5 px-3">
          <SkeletonCircle size="20px" stagger={3} />
          <SkeletonBlock height="12px" width="140px" stagger={3} className="rounded-[var(--radius-sm)]" />
          <SkeletonBlock height="12px" width="30px" stagger={3} className="rounded-[var(--radius-sm)]" />
        </div>
      </div>
    </div>
  )
}
