import { ReactNode } from 'react'

interface SkeletonContainerProps {
  children: ReactNode
  isLoading: boolean
  contentClassName?: string
}

/**
 * Wrapper que gerencia a transição entre skeleton e conteúdo real.
 * O skeleton fade-out e o conteúdo fade-in + slide-up com crossover.
 */
export function SkeletonContainer({ children, isLoading, contentClassName = '' }: SkeletonContainerProps) {
  return (
    <div className="relative">
      {isLoading && (
        <div className="skeleton-fade-out">
          {children}
        </div>
      )}
      {!isLoading && (
        <div className={['content-fade-in', contentClassName].join(' ')}>
          {children}
        </div>
      )}
    </div>
  )
}

interface SkeletonBlockProps {
  width?: string
  height?: string
  className?: string
  stagger?: number
  rounded?: boolean
}

/** Bloco retangular skeleton com shimmer */
export function SkeletonBlock({ width, height, className = '', stagger = 1, rounded = false }: SkeletonBlockProps) {
  return (
    <div
      className={[
        'skeleton',
        `skeleton-stagger-${Math.min(stagger, 6)}`,
        rounded ? 'skeleton-rounded' : '',
        className,
      ].join(' ')}
      style={{ width, height }}
    />
  )
}

interface SkeletonTextProps {
  lines?: number
  width?: string | string[]
  className?: string
  stagger?: number
}

/** Linha(s) de texto skeleton */
export function SkeletonText({ lines = 1, width, className = '', stagger = 1 }: SkeletonTextProps) {
  return (
    <div className={['space-y-2', className].join(' ')}>
      {Array.from({ length: lines }).map((_, i) => {
        const lineWidth = Array.isArray(width) ? width[i] : width
        return (
          <SkeletonBlock
            key={i}
            height="1em"
            width={lineWidth || '100%'}
            stagger={stagger}
            className="rounded-[var(--radius-sm)]"
          />
        )
      })}
    </div>
  )
}

interface SkeletonCircleProps {
  size?: string
  className?: string
  stagger?: number
}

/** Círculo skeleton (avatars, flags) */
export function SkeletonCircle({ size = '40px', className = '', stagger = 1 }: SkeletonCircleProps) {
  return (
    <SkeletonBlock
      width={size}
      height={size}
      className={['skeleton-rounded', className].join(' ')}
      stagger={stagger}
    />
  )
}

interface SkeletonCardProps {
  className?: string
  stagger?: number
  children?: ReactNode
}

/** Card skeleton com padding interno opcional */
export function SkeletonCard({ className = '', stagger = 1, children }: SkeletonCardProps) {
  return (
    <div className={['rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4', className].join(' ')}>
      {children || <SkeletonText lines={2} stagger={stagger} />}
    </div>
  )
}
