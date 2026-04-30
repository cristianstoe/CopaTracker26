import { memo, useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowsLeftRight } from '@phosphor-icons/react'

interface TradeCard {
  id: string
  label: string
  state: 'owned' | 'duplicate'
  owner: string
  color: string
}

const initialCards: TradeCard[] = [
  { id: 'c1', label: '047', state: 'duplicate', owner: 'Marina', color: 'bg-amber-400' },
  { id: 'c2', label: '128', state: 'owned', owner: 'Tiago', color: 'bg-sky-400' },
  { id: 'c3', label: '203', state: 'duplicate', owner: 'João', color: 'bg-rose-400' },
]

const CardFace = memo(function CardFace({ card }: { card: TradeCard }) {
  return (
    <motion.div
      layoutId={card.id}
      className={`relative w-20 h-24 md:w-28 md:h-36 rounded-xl border-2 flex flex-col items-center justify-center gap-1.5 ${
        card.state === 'owned'
          ? 'border-[var(--accent-primary)]/40 bg-[var(--accent-primary-dim)]'
          : 'border-[var(--accent-warm)]/40 bg-[var(--accent-warm-dim)]'
      }`}
      style={{ transformStyle: 'preserve-3d' }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      {/* Inner shine */}
      <div className="absolute inset-0 rounded-xl border border-white/[0.04] pointer-events-none" />
      <div className="absolute inset-0 rounded-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] pointer-events-none" />

      {/* Owner avatar */}
      <div className={`w-6 h-6 md:w-8 md:h-8 rounded-full ${card.color} flex items-center justify-center text-[10px] md:text-xs font-bold text-white`}>
        {card.owner[0]}
      </div>

      {/* Label */}
      <span className={`font-body text-sm md:text-lg font-bold tabular-nums ${
        card.state === 'owned' ? 'text-[var(--accent-primary)]' : 'text-[var(--accent-warm)]'
      }`}>
        {card.label}
      </span>

      {/* Status pill */}
      <span className={`text-[8px] md:text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded-full ${
        card.state === 'owned'
          ? 'bg-[var(--accent-primary)]/20 text-[var(--accent-primary)]'
          : 'bg-[var(--accent-warm)]/20 text-[var(--accent-warm)]'
      }`}>
        {card.state === 'owned' ? 'colada' : 'repetida'}
      </span>
    </motion.div>
  )
})

export default memo(function TradeStack() {
  const [cards, setCards] = useState(initialCards)
  const [step, setStep] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setStep((prev) => {
        const next = (prev + 1) % 3
        setCards((current) => {
          const nextCards = [...current]
          // Rotate positions: 0→1, 1→2, 2→0
          const temp = nextCards[0]
          nextCards[0] = nextCards[1]
          nextCards[1] = nextCards[2]
          nextCards[2] = temp
          return nextCards
        })
        return next
      })
    }, 2500)

    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Title */}
      <div className="flex items-center gap-2 text-[var(--text-muted)]">
        <ArrowsLeftRight weight="bold" className="w-4 h-4" />
        <span className="text-xs font-semibold uppercase tracking-widest">Troca em andamento</span>
      </div>

      {/* Cards row */}
      <div className="flex items-center gap-3 md:gap-6">
        {cards.map((card, index) => (
          <div key={card.id} className="flex items-center gap-3 md:gap-6">
            <AnimatePresence mode="popLayout">
              <CardFace card={card} />
            </AnimatePresence>
            {index < cards.length - 1 && (
              <motion.div
                animate={{ opacity: [0.3, 1, 0.3] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              >
                <ArrowsLeftRight weight="bold" className="w-5 h-5 text-[var(--text-muted)]" />
              </motion.div>
            )}
          </div>
        ))}
      </div>

      {/* Step indicator */}
      <div className="flex gap-1.5 mt-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
              i === step ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-default)]'
            }`}
          />
        ))}
      </div>
    </div>
  )
})
