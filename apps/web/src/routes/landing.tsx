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
  ArrowCounterClockwise,
  ChartLineUp,
} from '@phosphor-icons/react'
import StickerScatter from '../components/landing/sticker-scatter'
import TradeStack from '../components/landing/trade-stack'
import SolitaryAlbum from '../components/landing/solitary-album'
import HeroParticles from '../components/landing/hero-particles'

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
          <a href="/" className="flex items-center gap-2.5">
            <img src="/new-logo.png" alt="" className="h-7 w-auto" />
            <span className="font-display text-xl tracking-wider leading-none">CopaTracker</span>
          </a>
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
      <Section className="relative min-h-[100dvh] flex items-center pt-20 pb-16 md:pt-0 md:pb-0 overflow-hidden">
        <HeroParticles />
        <div className="relative z-10 max-w-5xl mx-auto px-5 md:px-8 w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-6 items-center">
            {/* Text */}
            <div>
              <motion.p
                variants={fadeUp}
                custom={0}
                className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-4"
              >
                Copa do Mundo 2026
              </motion.p>

              <motion.h1
                variants={fadeUp}
                custom={1}
                className="font-display text-5xl sm:text-6xl md:text-7xl tracking-wider leading-[0.9] text-[var(--text-primary)] mb-5"
              >
                Seu álbum de figurinhas
              </motion.h1>

              <motion.p
                variants={fadeUp}
                custom={2}
                className="text-lg md:text-xl text-[var(--text-secondary)] leading-relaxed max-w-[50ch] mb-8"
              >
                Colecione junto com amigos e família. Acompanhe tudo em tempo real. Sem planilha, sem papel, sem dor de cabeça.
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
                Comece agora. Sem cartão de crédito.
              </motion.p>
            </div>

            {/* Visual — StickerScatter, desktop only */}
            <motion.div
              variants={fadeUp}
              custom={1}
              className="hidden md:block"
            >
              <StickerScatter />
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 2: TRADE IN MOTION
          ═══════════════════════════════════════ */}
      <Section className="py-16 md:py-24 bg-[var(--bg-surface)] border-y border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-2">
              Troca inteligente
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95]">
              Figurinhas circulando.
            </h2>
            <p className="mt-3 text-[var(--text-secondary)] max-w-[50ch] mx-auto">
              Sua repetida é a figurinha que falta pro seu amigo. O CopaTracker conecta automaticamente quem precisa trocar.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} className="flex justify-center">
            <TradeStack />
          </motion.div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 3: PROBLEM vs SOLUTION
          ═══════════════════════════════════════ */}
      <Section id="como-funciona" className="py-24 md:py-32 bg-[var(--bg-base)]">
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
            {/* Block 1: Alone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp} className="order-2 md:order-1">
                <div className="w-12 h-12 bg-[var(--bg-raised)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                  <Users className="w-6 h-6 text-[var(--text-muted)]" />
                </div>
                <h3 className="font-display text-2xl md:text-4xl tracking-wider leading-[0.95] mb-3">
                  Você, sozinho, contra o álbum inteiro
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch]">
                  Colecionar figurinha é paixão. Mas quando falta aquela figurinha lendária, você fica travado sozinho, rodando a cidade em busca de uma troca justa.
                </p>
              </motion.div>
              <motion.div variants={fadeUp} className="order-1 md:order-2">
                <SolitaryAlbum />
              </motion.div>
            </div>

            {/* Block 2: Together */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp}>
                <div className="relative bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] overflow-hidden">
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
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 4: BENTO GRID (Funcionalidades)
          ═══════════════════════════════════════ */}
      <Section id="funcionalidades" className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Funcionalidades
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95]">
              Tudo que você precisa. Nada que você não precise.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
            {/* Large card — Shared Album */}
            <motion.div
              variants={fadeUp}
              className="md:col-span-2 bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-8 md:p-10 border border-[var(--border-subtle)] relative overflow-hidden group hover:border-[var(--border-default)] transition-colors"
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
                        className={`w-8 h-8 ${c} rounded-full border-2 border-[var(--bg-base)] flex items-center justify-center text-[10px] font-bold text-white`}
                      >
                        {['M', 'A', 'J', 'L'][i]}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs text-[var(--text-muted)]">4 pessoas online agora</span>
                </div>
              </div>
              <div className="absolute top-8 right-8 w-24 h-24 bg-[var(--accent-primary)]/5 rounded-full blur-2xl group-hover:bg-[var(--accent-primary)]/10 transition-colors" />
            </motion.div>

            {/* Small card — Free tier reframed */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--accent-primary-dim)] rounded-[var(--radius-xl)] p-8 border border-[var(--accent-primary)]/20 flex flex-col justify-between"
            >
              <div>
                <p className="font-display text-5xl md:text-6xl text-[var(--accent-primary)] tracking-wider">
                  1/3
                </p>
                <p className="mt-2 font-display text-lg text-[var(--text-primary)] tracking-wider">
                  DO ÁLBUM FREE
                </p>
              </div>
              <p className="mt-6 text-sm text-[var(--text-secondary)] leading-relaxed">
                Comece com mais de 30% do álbum sem pagar nada. Sem cartão, sem trial, sem pegadinha.
              </p>
            </motion.div>

            {/* 3 feature cards */}
            {[
              {
                icon: <ArrowsLeftRight weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />,
                title: 'Trocas inteligentes',
                text: 'Sabe aquela repetida? O sistema sugere quem precisa dela no seu grupo.',
              },
              {
                icon: <Crown weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />,
                title: 'Premium barato',
                text: 'Menos de R$ 5 por mês. Sério. Um cafezinho no centro de São Paulo custa mais.',
              },
              {
                icon: <Trophy weight="bold" className="w-5 h-5 text-[var(--text-secondary)]" />,
                title: 'Coleção histórica',
                text: 'Salve seus álbuns de cada Copa. Para sempre. Nunca perca uma memória.',
              },
            ].map((card, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] hover:border-[var(--border-default)] transition-colors"
              >
                <div className="w-10 h-10 bg-[var(--bg-raised)] rounded-xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                  {card.icon}
                </div>
                <h4 className="font-display text-lg tracking-wider mb-2">{card.title}</h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 5: WHY STAY (Switch cost ético)
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-base)] border-t border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Por que ficar
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95] mb-4">
              Seu álbum, sua história.
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto">
              Quando você chegar no limite do plano free, não precisa exportar planilha, não precisa recomeçar do zero. R$ 4,90 e tudo continua exatamente onde você parou.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: <Users weight="bold" className="w-5 h-5" />,
                title: 'Seu time inteiro aqui',
                text: 'Seu álbum compartilhado com amigos e família. Se você sai, todo mundo sai.',
              },
              {
                icon: <ArrowCounterClockwise weight="bold" className="w-5 h-5" />,
                title: 'Histórico preservado',
                text: 'Suas estatísticas, trocas e conquistas ficam guardadas. Nenhum outro app tem isso.',
              },
              {
                icon: <ChartLineUp weight="bold" className="w-5 h-5" />,
                title: 'Progresso real',
                text: 'Você acompanhou cada figurinha desde o início. Por que começar do zero agora?',
              },
            ].map((item, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)] text-center"
              >
                <div className="w-12 h-12 bg-[var(--bg-raised)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--border-subtle)] mx-auto text-[var(--accent-primary)]">
                  {item.icon}
                </div>
                <h4 className="font-display text-lg tracking-wider mb-2">{item.title}</h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{item.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 6: SOCIAL PROOF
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
          SECTION 7: PRICING
          ═══════════════════════════════════════ */}
      <Section id="preços" className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Preços
            </p>
            <h2 className="font-display text-3xl md:text-5xl tracking-wider leading-[0.95] mb-4">
              Comece grátis. Continue quando quiser.
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto">
              Use mais de 30% do álbum de graça. Quando sentir que vale a pena — e vai sentir — desbloqueie o resto por menos de um cafezinho.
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
                <p className="text-sm text-[var(--text-muted)]">Para começar sem compromisso</p>
              </div>
              <div className="mb-6">
                <span className="font-display text-4xl text-[var(--text-primary)]">R$ 0</span>
                <span className="text-[var(--text-secondary)]"> / para sempre</span>
              </div>
              <ul className="space-y-3 mb-8">
                {[
                  'Mais de 30% do álbum completo',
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
                  'Álbum completo, sem limites',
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
          SECTION 8: FOOTER CTA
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
              Comece agora. Sem cartão. Sem complicação.
            </p>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-24 pt-8 border-t border-[var(--border-subtle)]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <a href="/" className="flex items-center gap-2">
                <img src="/new-logo.png" alt="" className="h-6 w-auto" />
                <span className="font-display text-sm tracking-wider leading-none">CopaTracker</span>
              </a>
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

      {/* Inline CSS for infinite scroll testimonial */}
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
