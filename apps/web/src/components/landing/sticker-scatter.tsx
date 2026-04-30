import { memo } from 'react'
import { motion } from 'framer-motion'

interface StickerData {
  id: number
  label: string
  state: 'owned' | 'missing' | 'duplicate'
  x: string
  y: string
  rotateX: number
  rotateY: number
  rotateZ: number
  floatDuration: number
  floatDelay: number
  size: number
}

const stickers: StickerData[] = [
  { id: 1, label: '001', state: 'owned', x: '10%', y: '15%', rotateX: 12, rotateY: -18, rotateZ: 6, floatDuration: 5, floatDelay: 0, size: 72 },
  { id: 2, label: '042', state: 'missing', x: '65%', y: '8%', rotateX: -8, rotateY: 22, rotateZ: -4, floatDuration: 6, floatDelay: 0.5, size: 60 },
  { id: 3, label: '128', state: 'duplicate', x: '75%', y: '55%', rotateX: 15, rotateY: -10, rotateZ: 8, floatDuration: 4.5, floatDelay: 1, size: 68 },
  { id: 4, label: '089', state: 'owned', x: '20%', y: '60%', rotateX: -12, rotateY: 14, rotateZ: -6, floatDuration: 5.5, floatDelay: 1.5, size: 56 },
  { id: 5, label: '256', state: 'missing', x: '50%', y: '35%', rotateX: 8, rotateY: -20, rotateZ: 3, floatDuration: 7, floatDelay: 0.3, size: 64 },
  { id: 6, label: '315', state: 'owned', x: '85%', y: '25%', rotateX: -6, rotateY: 12, rotateZ: -8, floatDuration: 4, floatDelay: 0.8, size: 52 },
  { id: 7, label: '199', state: 'duplicate', x: '35%', y: '80%', rotateX: 10, rotateY: -14, rotateZ: 5, floatDuration: 6.5, floatDelay: 1.2, size: 58 },
]

const stateStyles = {
  owned: {
    border: 'border-[var(--accent-primary)]/30',
    bg: 'bg-[var(--accent-primary-dim)]',
    text: 'text-[var(--accent-primary)]',
    glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]',
  },
  missing: {
    border: 'border-[var(--border-default)]',
    bg: 'bg-[var(--bg-raised)]',
    text: 'text-[var(--text-muted)]',
    glow: '',
  },
  duplicate: {
    border: 'border-[var(--accent-warm)]/30',
    bg: 'bg-[var(--accent-warm-dim)]',
    text: 'text-[var(--accent-warm)]',
    glow: 'shadow-[0_0_20px_rgba(245,158,11,0.12)]',
  },
}

const FloatingSticker = memo(function FloatingSticker({ sticker }: { sticker: StickerData }) {
  const style = stateStyles[sticker.state]

  return (
    <motion.div
      className="absolute"
      style={{
        left: sticker.x,
        top: sticker.y,
        width: sticker.size,
        height: sticker.size * 1.25,
        perspective: 800,
      }}
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.8, delay: sticker.floatDelay, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        className={`w-full h-full rounded-xl border ${style.border} ${style.bg} ${style.glow} flex flex-col items-center justify-center relative overflow-hidden`}
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${sticker.rotateX}deg) rotateY(${sticker.rotateY}deg) rotateZ(${sticker.rotateZ}deg)`,
        }}
        animate={{ y: [0, -12, 0] }}
        transition={{
          duration: sticker.floatDuration,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: sticker.floatDelay,
        }}
      >
        {/* Inner border refraction effect */}
        <div className="absolute inset-0 rounded-xl border border-white/[0.04] pointer-events-none" />
        <div className="absolute inset-0 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] pointer-events-none" />

        {/* Sticker content */}
        <span className={`font-body text-[10px] font-semibold ${style.text} tabular-nums`}>
          {sticker.label}
        </span>

        {/* Status dot */}
        <div className="mt-1.5 flex items-center gap-1">
          {sticker.state === 'owned' && (
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
          )}
          {sticker.state === 'duplicate' && (
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-warm)] shadow-[0_0_6px_rgba(245,158,11,0.4)]" />
          )}
          {sticker.state === 'missing' && (
            <div className="w-1.5 h-1.5 rounded-full border border-[var(--text-muted)]" />
          )}
        </div>
      </motion.div>
    </motion.div>
  )
})

export default memo(function StickerScatter() {
  return (
    <div className="relative w-full h-full min-h-[480px] hidden md:block">
      {stickers.map((s) => (
        <FloatingSticker key={s.id} sticker={s} />
      ))}
    </div>
  )
})
