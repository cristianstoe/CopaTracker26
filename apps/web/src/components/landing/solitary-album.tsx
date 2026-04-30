import { memo } from 'react'
import { motion } from 'framer-motion'

interface Cell {
  id: number
  state: 'owned' | 'missing' | 'legendary'
}

// Sparse grid: only ~6 cells filled out of 20
const cells: Cell[] = [
  { id: 1, state: 'owned' },
  { id: 2, state: 'missing' },
  { id: 3, state: 'missing' },
  { id: 4, state: 'missing' },
  { id: 5, state: 'owned' },
  { id: 6, state: 'missing' },
  { id: 7, state: 'missing' },
  { id: 8, state: 'legendary' },
  { id: 9, state: 'missing' },
  { id: 10, state: 'missing' },
  { id: 11, state: 'owned' },
  { id: 12, state: 'missing' },
  { id: 13, state: 'missing' },
  { id: 14, state: 'owned' },
  { id: 15, state: 'missing' },
  { id: 16, state: 'missing' },
  { id: 17, state: 'owned' },
  { id: 18, state: 'missing' },
  { id: 19, state: 'missing' },
  { id: 20, state: 'missing' },
]

export default memo(function SolitaryAlbum() {
  return (
    <div className="relative bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-6 border border-[var(--border-subtle)] overflow-hidden">
      {/* Album header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest font-semibold">Album</p>
          <p className="text-sm font-semibold text-[var(--text-primary)]">Copa 2026</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-widest font-semibold">Progresso</p>
          <p className="text-sm font-semibold text-[var(--accent-primary)]">6 / 325</p>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-[var(--bg-raised)] rounded-full overflow-hidden mb-5">
        <motion.div
          className="h-full bg-[var(--accent-primary)] rounded-full"
          initial={{ width: 0 }}
          whileInView={{ width: '1.8%' }}
          viewport={{ once: true }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1], delay: 0.3 }}
        />
      </div>

      {/* Sticker grid */}
      <div className="grid grid-cols-5 gap-2">
        {cells.map((cell, i) => (
          <motion.div
            key={cell.id}
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.03, duration: 0.3 }}
            className={`aspect-square rounded-lg flex items-center justify-center relative ${
              cell.state === 'owned'
                ? 'bg-[var(--accent-primary-dim)] border border-[var(--accent-primary)]/25'
                : cell.state === 'legendary'
                ? 'bg-[var(--bg-raised)] border-2 border-dashed border-red-500/50'
                : 'bg-[var(--bg-raised)] border border-[var(--border-subtle)]'
            }`}
          >
            {cell.state === 'owned' && (
              <span className="text-[9px] font-body font-bold text-[var(--accent-primary)] tabular-nums">
                {cell.id.toString().padStart(3, '0')}
              </span>
            )}
            {cell.state === 'legendary' && (
              <>
                <motion.div
                  className="absolute inset-0 rounded-lg bg-red-500/10"
                  animate={{ opacity: [0.1, 0.25, 0.1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                />
                <span className="relative text-[11px] font-body font-bold text-red-400">?</span>
              </>
            )}
            {cell.state === 'missing' && (
              <span className="text-[9px] font-body text-[var(--text-muted)] tabular-nums">
                {cell.id.toString().padStart(3, '0')}
              </span>
            )}
          </motion.div>
        ))}
      </div>

      {/* Caption */}
      <div className="mt-4 text-center">
        <p className="text-xs text-[var(--text-muted)]">
          319 figurinhas faltando
        </p>
      </div>
    </div>
  )
})
