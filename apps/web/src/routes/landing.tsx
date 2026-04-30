'use client'

import { useRef } from 'react'
import { motion, useInView, useMotionValue, useTransform } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import {
  ArrowsLeftRight,
  Users,
  Crown,
  Trophy,
  Check,
  ArrowRight,
  Star,
} from '@phosphor-icons/react'
import PhoneMockup from '../components/landing/phone-mockup'
import CountUp from '../components/landing/count-up'

/* ───────────────────────────────────────────
   Animation variants
   ─────────────────────────────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

const staggerContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
}

/* ───────────────────────────────────────────
   Magnetic Button
   ─────────────────────────────────────────── */
function MagneticButton({
  children,
  variant = 'primary',
  className = '',
  onClick,
}: {
  children: React.ReactNode
  variant?: 'primary' | 'secondary' | 'ghost'
  className?: string
  onClick?: () => void
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const mx = useTransform(x, (v) => v * 0.3)
  const my = useTransform(y, (v) => v * 0.3)

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    x.set(e.clientX - cx)
    y.set(e.clientY - cy)
  }

  const handleMouseLeave = () => {
    x.set(0)
    y.set(0)
  }

  const base =
    'relative inline-flex items-center justify-center gap-2 font-body font-semibold text-sm rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40 active:scale-[0.98] active:-translate-y-[1px]'
  const styles = {
    primary:
      'bg-[var(--accent-primary)] text-[var(--text-inverse)] px-7 py-3.5 hover:bg-[var(--accent-primary-hover)] shadow-[0_8px_24px_-8px_rgba(16,185,129,0.35)]',
    secondary:
      'bg-[var(--bg-raised)] text-[var(--text-primary)] border border-[var(--border-default)] px-7 py-3.5 hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)]',
    ghost: 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] px-4 py-2',
  }

  return (
    <motion.button
      style={{ x: mx, y: my }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onClick={onClick}
      className={`${base} ${styles[variant]} ${className}`}
    >
      {children}
    </motion.button>
  )
}

/* ───────────────────────────────────────────
   Section wrapper with scroll reveal
   ─────────────────────────────────────────── */
function Section({
  children,
  className = '',
  id = '',
}: {
  children: React.ReactNode
  className?: string
  id?: string
}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: '-80px' })
  return (
    <motion.section
      ref={ref}
      id={id}
      initial="hidden"
      animate={isInView ? 'visible' : 'hidden'}
      variants={staggerContainer}
      className={className}
    >
      {children}
    </motion.section>
  )
}

/* ═══════════════════════════════════════════
   LANDING PAGE — DARK MODE (App Design System)
   ═══════════════════════════════════════════ */
export default function LandingPage() {
  const navigate = useNavigate()

  return (
    <div className="bg-[var(--bg-base)] text-[var(--text-primary)] font-body antialiased overflow-x-hidden">
      {/* ── Navbar ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--bg-base)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-[var(--accent-primary)] rounded-lg flex items-center justify-center">
              <Trophy weight="fill" className="w-4 h-4 text-[var(--text-inverse)]" />
            </div>
            <span className="font-display text-xl tracking-wider leading-none">CopaTracker</span>
          </div>
          <nav className="hidden md:flex items-center gap-1">
            {['Como funciona', 'Funcionalidades', 'Preços'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(/\s/g, '-')}`}
                className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] px-3 py-2 rounded-lg transition-colors"
              >
                {item}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/login')}
              className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] px-3 py-2 rounded-lg transition-colors"
            >
              Entrar
            </button>
            <button
              onClick={() => navigate('/register')}
              className="text-sm font-semibold bg-[var(--accent-primary)] text-[var(--text-inverse)] px-4 py-2 rounded-full hover:bg-[var(--accent-primary-hover)] transition-colors active:scale-[0.98]"
            >
              Criar álbum
            </button>
          </div>
        </div>
      </header>

      {/* ═══════════════════════════════════════
          SECTION 1: HERO
          ═══════════════════════════════════════ */}
      <Section className="min-h-[100dvh] flex items-center pt-20 pb-16 md:pt-0 md:pb-0">
        <div className="max-w-5xl mx-auto px-5 md:px-8 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-8 items-center">
            {/* Text */}
            <div className="order-2 md:order-1">
              <motion.p
                variants={fadeUp}
                custom={0}
                className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-4"
              >
                Colecionar é melhor junto
              </motion.p>
              <motion.h1
                variants={fadeUp}
                custom={1}
                className="font-display text-5xl md:text-6xl lg:text-7xl tracking-wider leading-[0.9] text-[var(--text-primary)] mb-5"
              >
                Seu álbum de figurinhas.{" "}
                <span className="text-[var(--accent-primary)]">Multiplicado.</span>
              </motion.h1>
              <motion.p
                variants={fadeUp}
                custom={2}
                className="text-base md:text-lg text-[var(--text-secondary)] leading-relaxed max-w-[55ch] mb-8"
              >
                325 figurinhas no plano free. E quando quiser mais, premium por menos de um cafezinho por mês. A grande diferença? Seu álbum é de todo mundo.
              </motion.p>
              <motion.div variants={fadeUp} custom={3} className="flex flex-wrap items-center gap-3">
                <MagneticButton onClick={() => navigate('/register')}>
                  Criar meu álbum grátis
                  <ArrowRight weight="bold" className="w-4 h-4" />
                </MagneticButton>
                <MagneticButton variant="secondary" onClick={() => navigate('/login')}>
                  Já tenho conta
                </MagneticButton>
              </motion.div>
              <motion.p variants={fadeUp} custom={4} className="mt-6 text-xs text-[var(--text-muted)]">
                Sem cartão de crédito. Sem complicação.
              </motion.p>
            </div>

            {/* Visual */}
            <div className="order-1 md:order-2 flex justify-center md:justify-end">
              <PhoneMockup />
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 2: PROBLEM vs SOLUTION
          ═══════════════════════════════════════ */}
      <Section id="como-funciona" className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="mb-16 md:mb-24">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Como funciona
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95]">
              Álbum sozinho é chato. Junto é outra história.
            </h2>
          </motion.div>

          <div className="space-y-20 md:space-y-32">
            {/* Block 1 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp} className="order-2 md:order-1">
                <div className="w-12 h-12 bg-[var(--bg-raised)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                  <Users className="w-6 h-6 text-[var(--text-muted)]" />
                </div>
                <h3 className="font-display text-2xl md:text-4xl tracking-wider leading-[0.95] mb-3">
                  Você, sozinho, contra 325 figurinhas
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch]">
                  Colecionar figurinha é paixão. Mas quando falta aquela figurinha lendária, você fica travado sozinho, rodando a cidade em busca de uma troca justa.
                </p>
              </motion.div>
              <motion.div variants={fadeUp} className="order-1 md:order-2">
                <div className="relative bg-[var(--bg-base)] rounded-[2rem] p-8 border border-[var(--border-default)]">
                  <div className="flex flex-col items-center gap-4 opacity-30 grayscale">
                    <div className="w-16 h-16 bg-[var(--border-default)] rounded-full" />
                    <div className="w-32 h-2 bg-[var(--border-default)] rounded-full" />
                    <div className="w-24 h-2 bg-[var(--border-default)] rounded-full" />
                    <div className="grid grid-cols-4 gap-2 mt-2">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} className="w-10 h-12 bg-[var(--border-default)] rounded-lg" />
                      ))}
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="font-display text-2xl text-[var(--text-muted)] tracking-wider">Sozinho</p>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Block 2 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp}>
                <div className="relative bg-[var(--bg-base)] rounded-[2rem] p-8 border border-[var(--border-default)] overflow-hidden">
                  <div className="flex items-center justify-center gap-4 mb-6">
                    {[
                      { bg: 'bg-amber-400', label: 'M' },
                      { bg: 'bg-sky-400', label: 'A' },
                      { bg: 'bg-rose-400', label: 'J' },
                      { bg: 'bg-emerald-400', label: 'L' },
                    ].map((a, i) => (
                      <motion.div
                        key={i}
                        initial={{ scale: 0 }}
                        whileInView={{ scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: i * 0.1, type: 'spring', stiffness: 200 }}
                        className={`w-12 h-12 ${a.bg} rounded-full flex items-center justify-center text-white font-bold text-sm shadow-lg`}
                      >
                        {a.label}
                      </motion.div>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-2">
                    {Array.from({ length: 12 }).map((_, i) => (
                      <div
                        key={i}
                        className={`w-full aspect-square rounded-lg flex items-center justify-center text-[10px] font-body font-semibold ${
                          i % 3 === 0
                            ? 'bg-[var(--accent-primary-dim)] text-[var(--accent-primary)] border border-[var(--accent-primary)]/20'
                            : 'bg-[var(--bg-raised)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                        }`}
                      >
                        {(i + 1).toString().padStart(3, '0')}
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
              <motion.div variants={fadeUp}>
                <div className="w-12 h-12 bg-[var(--accent-primary-dim)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--accent-primary)]/20">
                  <Users className="w-6 h-6 text-[var(--accent-primary)]" />
                </div>
                <h3 className="font-display text-2xl md:text-4xl tracking-wider leading-[0.95] mb-3">
                  Um álbum, vários craques
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch]">
                  No CopaTracker, seu álbum é compartilhado. Sua família, seus amigos, seu time do trabalho — todos colam, todos trocam, todos completam juntos em tempo real.
                </p>
              </motion.div>
            </div>

            {/* Block 3 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp} className="order-2 md:order-1">
                <div className="w-12 h-12 bg-[var(--accent-primary-dim)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--accent-primary)]/20">
                  <Crown className="w-6 h-6 text-[var(--accent-primary)]" />
                </div>
                <h3 className="font-display text-2xl md:text-4xl tracking-wider leading-[0.95] mb-3">
                  325 free. Depois, só vitória.
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch]">
                  Comece grátis com 325 figurinhas. Quando sentir que vale a pena — e vai sentir — o premium é tão barato que nem dói.
                </p>
              </motion.div>
              <motion.div variants={fadeUp} className="order-1 md:order-2">
                <div className="bg-[var(--bg-base)] rounded-[2rem] p-8 border border-[var(--border-default)] text-center">
                  <CountUp
                    target={325}
                    className="font-display text-6xl md:text-7xl text-[var(--accent-primary)] tracking-wider block"
                  />
                  <p className="mt-3 font-display text-xl text-[var(--text-primary)] tracking-wider">
                    FIGURINHAS FREE
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-muted)]">para começar sem pagar nada</p>
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 3: BENTO GRID
          ═══════════════════════════════════════ */}
      <Section id="funcionalidades" className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Funcionalidades
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95]">
              Tudo que você precisa. Nada que você não precise.
            </h2>
          </motion.div>

          {/* Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {/* Card Large - Shared Album */}
            <motion.div
              variants={fadeUp}
              className="md:col-span-2 bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 md:p-10 border border-[var(--border-subtle)] relative overflow-hidden group hover:border-[var(--border-default)] transition-colors"
            >
              <div className="relative z-10">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-[var(--accent-primary-dim)] rounded-xl flex items-center justify-center border border-[var(--accent-primary)]/20">
                    <Users weight="fill" className="w-5 h-5 text-[var(--accent-primary)]" />
                  </div>
                  <h3 className="font-display text-xl md:text-2xl tracking-wider">
                    Álbum compartilhado em tempo real
                  </h3>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[45ch] mb-6">
                  Várias pessoas gerenciando o mesmo álbum simultaneamente. Cada colada, cada troca, cada conquista — todo mundo vê ao vivo.
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {[
                      'bg-amber-400',
                      'bg-sky-400',
                      'bg-rose-400',
                      'bg-emerald-400',
                    ].map((c, i) => (
                      <div
                        key={i}
                        className={`w-8 h-8 ${c} rounded-full border-2 border-[var(--bg-surface)] flex items-center justify-center text-[10px] font-bold text-white`}
                      >
                        {['M', 'A', 'J', 'L'][i]}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">4 pessoas online agora</span>
                </div>
              </div>
              {/* Decorative pulse */}
              <div className="absolute top-8 right-8 w-24 h-24 bg-[var(--accent-primary)]/5 rounded-full blur-2xl group-hover:bg-[var(--accent-primary)]/10 transition-colors" />
            </motion.div>

            {/* Card Small - 325 Free */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--accent-primary-dim)] rounded-[var(--radius-xl)] p-8 border border-[var(--accent-primary)]/20 flex flex-col justify-between"
            >
              <div>
                <CountUp
                  target={325}
                  className="font-display text-5xl md:text-6xl text-[var(--accent-primary)] tracking-wider block"
                />
                <p className="mt-2 font-display text-lg text-[var(--text-primary)] tracking-wider">
                  FIGURINHAS FREE
                </p>
              </div>
              <p className="mt-6 text-sm text-[var(--text-secondary)] leading-relaxed">
                Para começar sem compromisso. Sem cartão, sem trial, sem pegadinha.
              </p>
            </motion.div>

            {/* Card 1 */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] hover:border-[var(--border-default)] transition-colors"
            >
              <div className="w-10 h-10 bg-[var(--bg-raised)] rounded-xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                <ArrowsLeftRight weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />
              </div>
              <h4 className="font-display text-lg tracking-wider mb-2">Trocas inteligentes</h4>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Sabe aquela repetida? O sistema sugere quem precisa dela no seu grupo.
              </p>
            </motion.div>

            {/* Card 2 */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] hover:border-[var(--border-default)] transition-colors"
            >
              <div className="w-10 h-10 bg-[var(--bg-raised)] rounded-xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                <Crown weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />
              </div>
              <h4 className="font-display text-lg tracking-wider mb-2">Premium barato</h4>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Menos de R$ 5 por mês. Sério. Um cafezinho no centro de São Paulo custa mais.
              </p>
            </motion.div>

            {/* Card 3 */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] hover:border-[var(--border-default)] transition-colors"
            >
              <div className="w-10 h-10 bg-[var(--bg-raised)] rounded-xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                <Trophy weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />
              </div>
              <h4 className="font-display text-lg tracking-wider mb-2">Coleção histórica</h4>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                Salve seus álbuns de cada Copa. Para sempre. Nunca perca uma memória.
              </p>
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 4: SOCIAL PROOF
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Quem já usa
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95]">
              Historias reais de quem coleciona junto.
            </h2>
          </motion.div>

          <motion.div variants={fadeUp} className="relative overflow-hidden">
            <div className="flex gap-5 animate-scroll hover:[animation-play-state:paused]">
              {[...testimonials, ...testimonials].map((t, i) => (
                <div
                  key={i}
                  className="flex-shrink-0 w-[300px] md:w-[360px] bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-6 border border-[var(--border-subtle)]"
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-[var(--bg-raised)] rounded-full flex items-center justify-center text-sm font-bold text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                      {t.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">{t.name}</p>
                      <p className="text-xs text-[var(--text-muted)]">{t.role}</p>
                    </div>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{t.text}</p>
                  <div className="flex gap-0.5 mt-4">
                    {Array.from({ length: 5 }).map((_, s) => (
                      <Star key={s} weight="fill" className="w-3.5 h-3.5 text-amber-400" />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 5: PRICING
          ═══════════════════════════════════════ */}
      <Section id="preços" className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Preços
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95] mb-4">
              Comece grátis. Cresça quando quiser.
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto">
              Nada de trial de 7 dias. Nada de "insira seu cartão". Use 325 figurinhas de graça pelo tempo que quiser.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-3xl mx-auto">
            {/* Free */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)]"
            >
              <div className="mb-6">
                <h3 className="font-display text-xl tracking-wider mb-1">Free Forever</h3>
                <p className="text-sm text-[var(--text-muted)]">Para quem quer experimentar</p>
              </div>
              <div className="mb-6">
                <span className="font-display text-4xl text-[var(--text-primary)]">R$ 0</span>
                <span className="text-[var(--text-secondary)]"> / para sempre</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  '325 figurinhas',
                  '1 álbum pessoal',
                  'Trocas básicas',
                  'Suporte por email',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                    <Check weight="bold" className="w-4 h-4 text-[var(--accent-primary)] flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3 rounded-full font-semibold text-sm bg-[var(--bg-raised)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] transition-colors active:scale-[0.98]"
              >
                Começar grátis
              </button>
            </motion.div>

            {/* Premium */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--accent-primary)]/30 relative overflow-hidden"
            >
              {/* Badge */}
              <div className="absolute top-5 right-5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-primary)] text-[var(--text-inverse)] px-3 py-1 rounded-full">
                  <Star weight="fill" className="w-3 h-3" />
                  Mais popular
                </span>
              </div>

              <div className="mb-6">
                <h3 className="font-display text-xl tracking-wider mb-1">Premium</h3>
                <p className="text-sm text-[var(--text-muted)]">Para quem leva a coleção a sério</p>
              </div>
              <div className="mb-6">
                <span className="font-display text-4xl text-[var(--accent-primary)]">R$ 4,90</span>
                <span className="text-[var(--text-secondary)]"> / mês</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  'Figurinhas ilimitadas',
                  'Álbuns compartilhados ilimitados',
                  'Estatísticas avançadas',
                  'Histórico de coleções',
                  'Trocas inteligentes',
                  'Suporte prioritário',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                    <Check weight="bold" className="w-4 h-4 text-[var(--accent-primary)] flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => navigate('/register')}
                className="w-full py-3 rounded-full font-semibold text-sm bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] transition-colors active:scale-[0.98] shadow-[0_8px_24px_-8px_rgba(16,185,129,0.4)]"
              >
                Quero o Premium
              </button>
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 6: FOOTER CTA
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8 text-center">
          <motion.div variants={fadeUp}>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95] text-[var(--text-primary)] mb-4">
              Sua próxima figurinha está esperando.
            </h2>
            <p className="text-lg text-[var(--text-secondary)] mb-10">
              E provavelmente seu amigo já tem ela.
            </p>
            <MagneticButton onClick={() => navigate('/register')} className="text-base px-10 py-4">
              Criar álbum grátis
              <ArrowRight weight="bold" className="w-5 h-5" />
            </MagneticButton>
            <p className="mt-6 text-xs text-[var(--text-muted)]">
              325 figurinhas grátis. Sem cartão. Sem complicação.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-24 pt-8 border-t border-[var(--border-subtle)]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 bg-[var(--accent-primary)] rounded-md flex items-center justify-center">
                  <Trophy weight="fill" className="w-3.5 h-3.5 text-[var(--text-inverse)]" />
                </div>
                <span className="font-display text-sm text-[var(--text-primary)] tracking-wider">CopaTracker</span>
              </div>
              <nav className="flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--text-muted)]">
                <a href="#como-funciona" className="hover:text-[var(--text-secondary)] transition-colors">Como funciona</a>
                <a href="#funcionalidades" className="hover:text-[var(--text-secondary)] transition-colors">Funcionalidades</a>
                <a href="#preços" className="hover:text-[var(--text-secondary)] transition-colors">Preços</a>
                <span className="hover:text-[var(--text-secondary)] transition-colors cursor-pointer">Termos</span>
                <span className="hover:text-[var(--text-secondary)] transition-colors cursor-pointer">Contato</span>
              </nav>
              <p className="text-xs text-[var(--text-muted)]">© 2026 CopaTracker</p>
            </div>
          </motion.div>
        </div>
      </Section>

      {/* Inline CSS for infinite scroll */}
      <style>{`
        @keyframes scroll {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-scroll {
          animation: scroll 30s linear infinite;
        }
      `}</style>
    </div>
  )
}

/* ───────────────────────────────────────────
   Testimonials data
   ─────────────────────────────────────────── */
const testimonials = [
  {
    initials: 'MR',
    name: 'Marina Rocha',
    role: 'São Paulo, SP',
    text: 'Minha família de 4 pessoas completou o álbum em 2 semanas. Impossível sozinho.',
  },
  {
    initials: 'TB',
    name: 'Tiago Borges',
    role: 'Curitiba, PR',
    text: 'Meu time do trabalho tem uma rivalidade sã agora. Quem cola mais figurinhas?',
  },
  {
    initials: 'LC',
    name: 'Larissa Campos',
    role: 'Belo Horizonte, MG',
    text: 'Paguei o premium no primeiro dia. R$ 4,90 é ridículo pelo que entrega.',
  },
  {
    initials: 'GF',
    name: 'Gabriel Fernandes',
    role: 'Rio de Janeiro, RJ',
    text: 'Finalmente um app de figurinha que não parece feito em 2008. Design impecável.',
  },
  {
    initials: 'AS',
    name: 'Amanda Souza',
    role: 'Porto Alegre, RS',
    text: 'Meu namorado e eu criamos um álbum juntos. Virou nosso hobby favorito do ano.',
  },
]
