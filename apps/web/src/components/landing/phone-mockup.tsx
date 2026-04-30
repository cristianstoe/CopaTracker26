'use client'

import { motion } from 'framer-motion'

export default function PhoneMockup() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="relative mx-auto w-[280px] md:w-[320px]"
    >
      {/* Floating animation wrapper */}
      <motion.div
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Phone frame */}
        <div className="relative rounded-[2.5rem] bg-[#111111] p-2 shadow-[0_32px_64px_-16px_rgba(0,0,0,0.5)] border border-[var(--border-subtle)]">
          {/* Screen */}
          <div className="relative overflow-hidden rounded-[2rem] bg-[var(--bg-base)] aspect-[9/19]">
            {/* Notch */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-6 bg-[#111111] rounded-b-2xl z-10" />

            {/* App Header */}
            <div className="pt-8 pb-3 px-4 bg-[var(--accent-primary)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-white/70 uppercase tracking-widest font-medium">Album</p>
                  <p className="text-sm font-semibold text-white leading-tight">Copa 2026</p>
                </div>
                {/* Shared avatars */}
                <div className="flex -space-x-1.5">
                  {[
                    'bg-amber-400',
                    'bg-sky-400',
                    'bg-rose-400',
                    'bg-emerald-400',
                  ].map((color, i) => (
                    <div
                      key={i}
                      className={`w-6 h-6 rounded-full ${color} border-2 border-[var(--accent-primary)] flex items-center justify-center`}
                    >
                      <span className="text-[8px] font-bold text-white/90">
                        {['M', 'A', 'J', '+2'][i]}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Progress bar */}
            <div className="px-4 py-3 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[10px] text-[var(--text-muted)] font-medium uppercase tracking-wider">Progresso</span>
                <span className="text-[10px] text-[var(--accent-primary)] font-semibold">247 / 325</span>
              </div>
              <div className="h-1.5 bg-[var(--bg-raised)] rounded-full overflow-hidden">
                <div className="h-full w-[76%] bg-[var(--accent-primary)] rounded-full" />
              </div>
            </div>

            {/* Sticker grid mock */}
            <div className="p-3 grid grid-cols-4 gap-1.5">
              {Array.from({ length: 16 }).map((_, i) => {
                const states = ['owned', 'owned', 'owned', 'missing', 'duplicate', 'owned', 'owned', 'missing']
                const state = states[i % states.length]
                return (
                  <div
                    key={i}
                    className={`aspect-square rounded-lg flex items-center justify-center ${
                      state === 'owned'
                        ? 'bg-[var(--accent-primary-dim)] border border-[var(--accent-primary)]/20'
                        : state === 'duplicate'
                        ? 'bg-[var(--accent-warm-dim)] border border-[var(--accent-warm)]/20'
                        : 'bg-[var(--bg-raised)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {state === 'owned' && (
                      <span className="text-[8px] font-body font-semibold text-[var(--accent-primary)]">
                        {(i + 1).toString().padStart(3, '0')}
                      </span>
                    )}
                    {state === 'duplicate' && (
                      <span className="text-[8px] font-body font-semibold text-[var(--accent-warm)]">
                        {(i + 1).toString().padStart(3, '0')}
                      </span>
                    )}
                    {state === 'missing' && (
                      <span className="text-[8px] font-body text-[var(--text-muted)]">
                        {(i + 1).toString().padStart(3, '0')}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>

            {/* Bottom indicator */}
            <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-1 bg-[var(--border-default)] rounded-full" />
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute -top-4 -right-4 w-16 h-16 bg-[var(--accent-primary)]/10 rounded-full blur-xl" />
        <div className="absolute -bottom-6 -left-6 w-20 h-20 bg-[var(--accent-primary)]/5 rounded-full blur-xl" />
      </motion.div>
    </motion.div>
  )
}
