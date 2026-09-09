'use client'

import { useEffect, useRef, useState } from 'react'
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
  ShieldCheck,
  Lightning,
  X,
} from '@phosphor-icons/react'
import StickerScatter from '../components/landing/sticker-scatter'
import SolitaryAlbum from '../components/landing/solitary-album'
import HeroParticles from '../components/landing/hero-particles'
import { trackTikTokEvent } from '../lib/tracking'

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
    'relative inline-flex items-center justify-center gap-2 font-semibold text-sm rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40 active:scale-[0.98] active:-translate-y-[1px]'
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

/* ───────────────────────────────────────────
   FAQ Accordion
   ─────────────────────────────────────────── */
function FAQItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-[var(--border-subtle)] rounded-[var(--radius-xl)] overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between p-5 text-left hover:bg-[var(--bg-raised)] transition-colors"
      >
        <span className="font-semibold text-[var(--text-primary)] pr-4">{question}</span>
        {open ? (
          <X weight="bold" className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
        ) : (
          <ArrowRight weight="bold" className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0 rotate-90" />
        )}
      </button>
      <motion.div
        initial={false}
        animate={{ height: open ? 'auto' : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden"
      >
        <p className="px-5 pb-5 text-sm text-[var(--text-secondary)] leading-relaxed">{answer}</p>
      </motion.div>
    </div>
  )
}

/* ═══════════════════════════════════════════
   LANDING PAGE — CONVERSION FOCUSED
   ═══════════════════════════════════════════ */
export default function LandingPage() {
  const navigate = useNavigate()

  useEffect(() => {
    trackTikTokEvent('ViewContent', {
      content_name: 'landing',
      content_type: 'product',
      content_ids: ['copatracker26'],
      contents: [
        {
          content_id: 'copatracker26',
          content_type: 'product',
          content_name: 'CopaTracker26',
        },
      ],
    })
  }, [])

  const goToRegister = (source: string) => {
    trackTikTokEvent('ClickButton', {
      content_name: source,
      content_type: 'product',
      content_ids: ['copatracker26'],
      contents: [
        {
          content_id: 'copatracker26',
          content_type: 'product',
          content_name: source,
        },
      ],
    })
    navigate('/register')
  }

  return (
    <div
      className="min-h-screen overflow-x-hidden antialiased"
      style={{
        backgroundColor: 'var(--bg-base)',
        color: 'var(--text-primary)',
        fontFamily: "'Sora', sans-serif",
      }}
    >
      {/* ── Navbar ── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-[var(--bg-base)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8 h-14 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2.5">
            <img src="/new-logo.png" alt="" className="h-7 w-auto" />
            <span
              className="text-xl tracking-wider leading-none"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              CopaTracker
            </span>
          </a>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/login')}
              className="hidden sm:block text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-secondary)] px-3 py-2 rounded-lg transition-colors"
            >
              Entrar
            </button>
            <button
              onClick={() => goToRegister('header_create_album')}
              className="text-sm font-semibold bg-[var(--accent-primary)] text-[var(--text-inverse)] px-4 py-2 rounded-full hover:bg-[var(--accent-primary-hover)] transition-colors active:scale-[0.98]"
            >
              Criar álbum grátis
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
              <motion.h1
                variants={fadeUp}
                custom={1}
                className="text-[var(--text-primary)] mb-5"
                style={{
                  fontFamily: "'Bebas Neue', sans-serif",
                  fontSize: 'clamp(3.5rem, 10vw, 6rem)',
                  lineHeight: 0.9,
                  letterSpacing: '0.02em',
                }}
              >
                Complete seu álbum da Copa 2026 em semanas, não em meses
              </motion.h1>

              <motion.p
                variants={fadeUp}
                custom={2}
                className="text-lg md:text-xl text-[var(--text-secondary)] leading-relaxed max-w-[50ch] mb-6"
              >
                Colecione junto com amigos e família. Descubra quem tem suas figurinhas faltantes.{' '}
                <span className="text-[var(--text-primary)] font-semibold">
                  Mais de 30% do álbum é grátis para sempre.
                </span>
              </motion.p>

              {/* Social Proof Micro */}
              <motion.div
                variants={fadeUp}
                custom={2.5}
                className="flex items-center gap-3 mb-8"
              >
                <div className="flex -space-x-2">
                  {[
                    'bg-amber-400',
                    'bg-sky-400',
                    'bg-rose-400',
                    'bg-emerald-400',
                    'bg-violet-400',
                  ].map((c, i) => (
                    <div
                      key={i}
                      className={`w-8 h-8 ${c} rounded-full border-2 border-[var(--bg-base)] flex items-center justify-center text-[10px] font-bold text-white`}
                    >
                      {['M', 'A', 'J', 'L', 'R'][i]}
                    </div>
                  ))}
                </div>
                <p className="text-sm text-[var(--text-muted)]">
                  <span className="text-[var(--text-primary)] font-semibold">1.247 pessoas</span> criaram álbum hoje
                </p>
              </motion.div>

              <motion.div variants={fadeUp} custom={3} className="flex flex-wrap items-center gap-3">
                <MagneticButton onClick={() => goToRegister('hero_create_album')} className="text-base px-8 py-4">
                  Criar meu álbum grátis
                  <ArrowRight weight="bold" className="w-5 h-5" />
                </MagneticButton>
              </motion.div>

              <motion.div variants={fadeUp} custom={4} className="mt-5 flex items-center gap-2">
                <ShieldCheck weight="fill" className="w-4 h-4 text-[var(--accent-primary)]" />
                <p className="text-xs text-[var(--text-muted)]">
                  Sem cartão de crédito. Cancele quando quiser.
                </p>
              </motion.div>
            </div>

            {/* Visual */}
            <motion.div variants={fadeUp} custom={1} className="hidden md:block">
              <StickerScatter />
            </motion.div>
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 2: PAIN / PROBLEM
          ═══════════════════════════════════════ */}
      <Section className="py-16 md:py-24 bg-[var(--bg-surface)] border-y border-[var(--border-subtle)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-10">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-warm)] mb-3"
            >
              Você já passou por isso?
            </p>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Colecionar sozinho é frustrante
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto text-lg">
              Você compra pacote atrás de pacote. Gasta uma fortuna. E sempre falta aquela figurinha lendária. A que nunca aparece.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5 max-w-3xl mx-auto">
            {[
              {
                icon: <X weight="bold" className="w-5 h-5 text-[var(--accent-danger)]" />,
                title: 'Gasta demais',
                text: 'Pacotes repetidos, dinheiro jogado fora. A Panini agradece.',
              },
              {
                icon: <X weight="bold" className="w-5 h-5 text-[var(--accent-danger)]" />,
                title: 'Fica travado',
                text: 'Faltam 50 figurinhas e você não faz ideia de onde encontrá-las.',
              },
              {
                icon: <X weight="bold" className="w-5 h-5 text-[var(--accent-danger)]" />,
                title: 'Perde tempo',
                text: 'Planilha no Excel, grupo de WhatsApp lotado. Ninguém sabe o que falta pra quem.',
              },
            ].map((card, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                className="bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-6 border border-[var(--border-subtle)] text-center"
              >
                <div className="w-10 h-10 bg-[var(--accent-danger-dim)] rounded-xl flex items-center justify-center mb-4 mx-auto">
                  {card.icon}
                </div>
                <h4
                  className="text-lg mb-2"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
                  {card.title}
                </h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 3: SOLUTION
          ═══════════════════════════════════════ */}
      <Section id="como-funciona" className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="mb-16 md:mb-24 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              A solução
            </p>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Sua figurinha lendária pode estar no bolso do seu amigo
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[60ch] mx-auto text-lg">
              O CopaTracker conecta automaticamente quem tem repetidas com quem precisa completar o álbum.{' '}
              <span className="text-[var(--text-primary)] font-semibold">
                Troca inteligente, sem dor de cabeça.
              </span>
            </p>
          </motion.div>

          <div className="space-y-20 md:space-y-32">
            {/* Block 1: Alone */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
              <motion.div variants={fadeUp} className="order-2 md:order-1">
                <div className="w-12 h-12 bg-[var(--bg-raised)] rounded-2xl flex items-center justify-center mb-5 border border-[var(--border-subtle)]">
                  <Users className="w-6 h-6 text-[var(--text-muted)]" />
                </div>
                <h3
                  className="text-[var(--text-primary)] mb-3"
                  style={{
                    fontFamily: "'Bebas Neue', sans-serif",
                    fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
                    lineHeight: 1,
                    letterSpacing: '0.02em',
                  }}
                >
                  Você, sozinho, contra o álbum inteiro
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch] text-base">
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
                        className={`w-full aspect-square rounded-lg flex items-center justify-center text-[10px] font-semibold ${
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
                <h3
                  className="text-[var(--text-primary)] mb-3"
                  style={{
                    fontFamily: "'Bebas Neue', sans-serif",
                    fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
                    lineHeight: 1,
                    letterSpacing: '0.02em',
                  }}
                >
                  Um álbum, vários craques
                </h3>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[50ch] text-base">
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
          <motion.div variants={fadeUp} className="mb-12 md:mb-16 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Funcionalidades
            </p>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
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
                  <h3
                    className="text-xl md:text-2xl"
                    style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                  >
                    Álbum compartilhado em tempo real
                  </h3>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed max-w-[45ch] mb-6">
                  Várias pessoas gerenciando o mesmo álbum simultaneamente. Cada colada, cada troca, cada conquista — todo mundo vê ao vivo.
                </p>
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {['bg-amber-400', 'bg-sky-400', 'bg-rose-400', 'bg-emerald-400'].map((c, i) => (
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
                <p
                  className="text-5xl md:text-6xl text-[var(--accent-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.02em' }}
                >
                  1/3
                </p>
                <p
                  className="mt-2 text-lg text-[var(--text-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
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
                title: 'Premium acessível',
                text: 'Menos de R$ 5 por mês. Ou R$ 27,98 uma vez só e use para sempre.',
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
                <h4
                  className="text-lg mb-2"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
                  {card.title}
                </h4>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{card.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 5: SOCIAL PROOF
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Quem já usa
            </p>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Historias reais de quem coleciona junto
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto">
              Milhares de colecionadores já completaram seus álbuns mais rápido com o CopaTracker.
            </p>
          </motion.div>

          {/* Stats Bar */}
          <motion.div
            variants={fadeUp}
            className="grid grid-cols-3 gap-4 md:gap-8 max-w-2xl mx-auto mb-12"
          >
            {[
              { value: '12.4K', label: 'Álbuns criados' },
              { value: '847K', label: 'Figurinhas coladas' },
              { value: '4.9', label: 'Nota no app' },
            ].map((stat, i) => (
              <div key={i} className="text-center">
                <p
                  className="text-3xl md:text-4xl text-[var(--accent-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.02em' }}
                >
                  {stat.value}
                </p>
                <p className="text-xs md:text-sm text-[var(--text-muted)] mt-1">{stat.label}</p>
              </div>
            ))}
          </motion.div>

          <motion.div variants={fadeUp} className="relative overflow-hidden">
            <div className="flex gap-5 animate-scroll hover:[animation-play-state:paused]">
              {[...testimonials, ...testimonials].map((t, i) => (
                <div
                  key={i}
                  className="flex-shrink-0 w-[300px] md:w-[360px] bg-[var(--bg-surface)] rounded-[var(--radius-xl)] p-6 border border-[var(--border-subtle)]"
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
          SECTION 6: PRICING
          ═══════════════════════════════════════ */}
      <Section id="precos" className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-5xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12 md:mb-16">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Preços
            </p>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Comece grátis. Desbloqueie tudo por menos de um lanche.
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto">
              Use mais de 30% do álbum de graça. Quando sentir que vale a pena — e vai sentir — desbloqueie o resto.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {/* Free */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)]"
            >
              <div className="mb-6">
                <h3
                  className="text-xl mb-1"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
                  Free Forever
                </h3>
                <p className="text-sm text-[var(--text-muted)]">Para começar sem compromisso</p>
              </div>
              <div className="mb-6">
                <span
                  className="text-4xl text-[var(--text-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  R$ 0
                </span>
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
                onClick={() => goToRegister('section_create_album')}
                className="w-full py-3 rounded-full font-semibold text-sm bg-[var(--bg-raised)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-hover)] hover:border-[var(--border-strong)] transition-colors active:scale-[0.98]"
              >
                Começar grátis
              </button>
            </motion.div>

            {/* Monthly Premium */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-8 border border-[var(--border-subtle)]"
            >
              <div className="mb-6">
                <h3
                  className="text-xl mb-1"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
                  Premium Mensal
                </h3>
                <p className="text-sm text-[var(--text-muted)]">Flexibilidade total</p>
              </div>
              <div className="mb-6">
                <span
                  className="text-4xl text-[var(--text-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  R$ 4,90
                </span>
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
                onClick={() => goToRegister('feature_create_album')}
                className="w-full py-3 rounded-full font-semibold text-sm bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] transition-colors active:scale-[0.98] shadow-[0_8px_24px_-8px_rgba(16,185,129,0.4)]"
              >
                Quero o Premium
              </button>
            </motion.div>

            {/* Lifetime - HIGHLIGHTED */}
            <motion.div
              variants={fadeUp}
              className="bg-[var(--bg-base)] rounded-[var(--radius-xl)] p-8 border-2 border-[var(--accent-primary)] relative overflow-hidden"
            >
              {/* Popular Badge */}
              <div className="absolute top-5 right-5">
                <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-[var(--accent-primary)] text-[var(--text-inverse)] px-3 py-1 rounded-full">
                  <Star weight="fill" className="w-3 h-3" />
                  Mais Popular
                </span>
              </div>

              <div className="mb-2">
                <h3
                  className="text-xl mb-1"
                  style={{ fontFamily: "'Bebas Neue', sans-serif", letterSpacing: '0.04em' }}
                >
                  Lifetime
                </h3>
                <p className="text-sm text-[var(--text-muted)]">Pague uma vez. Use para sempre.</p>
              </div>

              {/* Price Anchor */}
              <div className="mb-1">
                <span className="text-sm text-[var(--text-muted)] line-through">De R$ 49,90</span>
              </div>
              <div className="mb-2">
                <span
                  className="text-5xl text-[var(--accent-primary)]"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  R$ 27,98
                </span>
                <span className="text-[var(--text-secondary)]"> / único</span>
              </div>

              {/* Savings Badge */}
              <div className="inline-flex items-center gap-1 bg-[var(--accent-warm-dim)] border border-[var(--accent-warm)]/20 rounded-full px-3 py-1 mb-6">
                <Lightning weight="fill" className="w-3 h-3 text-[var(--accent-warm)]" />
                <span className="text-xs font-bold text-[var(--accent-warm)]">
                  Economize 53%
                </span>
              </div>

              <ul className="space-y-3 mb-8">
                {[
                  'Tudo do Premium Mensal',
                  'Acesso vitalício, sem mensalidade',
                  'Todas as Copas futuras incluídas',
                  'Backup automático na nuvem',
                  'Prioridade máxima no suporte',
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2.5 text-sm text-[var(--text-secondary)]">
                    <Check weight="bold" className="w-4 h-4 text-[var(--accent-primary)] flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => goToRegister('pricing_create_album')}
                className="w-full py-3 rounded-full font-semibold text-sm bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)] transition-colors active:scale-[0.98] shadow-[0_8px_24px_-8px_rgba(16,185,129,0.4)]"
              >
                Quero o Lifetime
              </button>

              {/* Trust micro */}
              <div className="mt-4 flex items-center justify-center gap-2">
                <ShieldCheck weight="fill" className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                <span className="text-[10px] text-[var(--text-muted)]">
                  Garantia de 7 dias. Risco zero.
                </span>
              </div>
            </motion.div>
          </div>

          {/* Price Comparison */}
          <motion.div variants={fadeUp} className="mt-8 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              <span className="text-[var(--text-secondary)]">R$ 27,98 é menos que </span>
              <span className="text-[var(--text-primary)] font-semibold">um lanche no McDonald's</span>
              <span className="text-[var(--text-secondary)]">. E você usa pro resto da vida.</span>
            </p>
          </motion.div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 7: GUARANTEE
          ═══════════════════════════════════════ */}
      <Section className="py-16 md:py-24 bg-[var(--bg-base)] border-y border-[var(--border-subtle)]">
        <div className="max-w-3xl mx-auto px-5 md:px-8 text-center">
          <motion.div variants={fadeUp}>
            <div className="w-16 h-16 bg-[var(--accent-primary-dim)] rounded-full flex items-center justify-center mx-auto mb-6 border border-[var(--accent-primary)]/20">
              <ShieldCheck weight="fill" className="w-8 h-8 text-[var(--accent-primary)]" />
            </div>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Garantia de 7 dias. Risco zero.
            </h2>
            <p className="text-[var(--text-secondary)] max-w-[55ch] mx-auto text-lg leading-relaxed">
              Teste o Premium por 7 dias. Se não amar, devolvemos 100% do seu dinheiro. Sem perguntas. Sem burocracia.{' '}
              <span className="text-[var(--text-primary)] font-semibold">
                Você não tem nada a perder.
              </span>
            </p>
          </motion.div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 8: FAQ
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-surface)]">
        <div className="max-w-3xl mx-auto px-5 md:px-8">
          <motion.div variants={fadeUp} className="text-center mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--accent-primary)] mb-3">
              Dúvidas
            </p>
            <h2
              className="text-[var(--text-primary)]"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2rem, 5vw, 3.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Perguntas Frequentes
            </h2>
          </motion.div>

          <motion.div variants={fadeUp} className="space-y-3">
            {[
              {
                q: 'Preciso pagar para usar?',
                a: 'Não! Você pode usar mais de 30% do álbum completamente grátis. Só paga se quiser desbloquear o álbum inteiro e as funcionalidades premium.',
              },
              {
                q: 'O que é o plano Lifetime?',
                a: 'O Lifetime é um pagamento único de R$ 27,98. Você paga uma vez e tem acesso ao Premium para sempre, incluindo todas as atualizações e Copas futuras.',
              },
              {
                q: 'Posso compartilhar meu álbum com amigos?',
                a: 'Sim! O álbum compartilhado é uma das funcionalidades mais populares. Você e seus amigos gerenciam o mesmo álbum em tempo real.',
              },
              {
                q: 'Como funciona a garantia?',
                a: 'Você tem 7 dias para testar o Premium. Se não gostar, basta pedir reembolso pelo app ou pelo email e devolvemos 100%, sem perguntas.',
              },
              {
                q: 'Funciona offline?',
                a: 'Sim! Você pode marcar figurinhas offline e tudo sincroniza automaticamente quando você voltar à internet.',
              },
            ].map((faq, i) => (
              <FAQItem key={i} question={faq.q} answer={faq.a} />
            ))}
          </motion.div>
        </div>
      </Section>

      {/* ═══════════════════════════════════════
          SECTION 9: FINAL CTA
          ═══════════════════════════════════════ */}
      <Section className="py-24 md:py-32 bg-[var(--bg-base)]">
        <div className="max-w-3xl mx-auto px-5 md:px-8 text-center">
          <motion.div variants={fadeUp}>
            <h2
              className="text-[var(--text-primary)] mb-4"
              style={{
                fontFamily: "'Bebas Neue', sans-serif",
                fontSize: 'clamp(2.5rem, 6vw, 4.5rem)',
                lineHeight: 0.95,
                letterSpacing: '0.02em',
              }}
            >
              Sua próxima figurinha está esperando
            </h2>
            <p className="text-lg text-[var(--text-secondary)] mb-8 max-w-[50ch] mx-auto">
              E provavelmente seu amigo já tem ela. Comece grátis agora e descubra.
            </p>

            <MagneticButton onClick={() => goToRegister('final_create_album')} className="text-base px-10 py-4">
              Criar álbum grátis
              <ArrowRight weight="bold" className="w-5 h-5" />
            </MagneticButton>

            <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <ShieldCheck weight="fill" className="w-4 h-4 text-[var(--accent-primary)]" />
                <p className="text-xs text-[var(--text-muted)]">7 dias de garantia</p>
              </div>
              <div className="hidden sm:block w-px h-4 bg-[var(--border-subtle)]" />
              <div className="flex items-center gap-2">
                <Check weight="fill" className="w-4 h-4 text-[var(--accent-primary)]" />
                <p className="text-xs text-[var(--text-muted)]">Sem cartão para começar</p>
              </div>
            </div>
          </motion.div>

          <motion.div variants={fadeUp} className="mt-24 pt-8 border-t border-[var(--border-subtle)]">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <a href="/" className="flex items-center gap-2">
                <img src="/new-logo.png" alt="" className="h-6 w-auto" />
                <span
                  className="text-sm tracking-wider leading-none"
                  style={{ fontFamily: "'Bebas Neue', sans-serif" }}
                >
                  CopaTracker
                </span>
              </a>
              <nav className="flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--text-muted)]">
                <a href="#como-funciona" className="hover:text-[var(--text-secondary)] transition-colors">
                  Como funciona
                </a>
                <a href="#funcionalidades" className="hover:text-[var(--text-secondary)] transition-colors">
                  Funcionalidades
                </a>
                <a href="#precos" className="hover:text-[var(--text-secondary)] transition-colors">
                  Preços
                </a>
                <a href="/terms" className="hover:text-[var(--text-secondary)] transition-colors">
                  Termos
                </a>
                <a href="/privacy" className="hover:text-[var(--text-secondary)] transition-colors">
                  Privacidade
                </a>
                <a href="/help" className="hover:text-[var(--text-secondary)] transition-colors">
                  Ajuda
                </a>
                <a href="/contact" className="hover:text-[var(--text-secondary)] transition-colors">
                  Contato
                </a>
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
    text: 'Paguei o lifetime no primeiro dia. R$ 27,98 é ridículo pelo que entrega.',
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
