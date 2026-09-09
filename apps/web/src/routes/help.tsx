import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import { ArrowLeft, CaretDown, Question, Users, Crown, Lock, DeviceMobile, CreditCard, Envelope } from '@phosphor-icons/react'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

const faqs = [
  {
    icon: Users,
    accent: 'var(--accent-primary)',
    bg: 'var(--accent-primary-dim)',
    question: 'Como funciona um álbum compartilhado?',
    answer:
      'Você cria um álbum e recebe um código de convite. Envie esse código para amigos ou familiares. Quando eles entram, todos podem ver e marcar figurinhas em tempo real. É perfeito para grupos que trocam entre si.',
  },
  {
    icon: Crown,
    accent: 'var(--accent-warm)',
    bg: 'var(--accent-warm-dim)',
    question: 'O que o Premium oferece?',
    answer:
      'O Premium remove limites de álbuns e membros, desbloqueia temas exclusivos e prioriza atualizações. Temos um plano mensal (R$ 4,90) e um plano vitalício (R$ 27,98).',
  },
  {
    icon: Lock,
    accent: 'var(--accent-info)',
    bg: 'var(--accent-info-dim)',
    question: 'É seguro usar o CopaTracker26?',
    answer:
      'Sim. Usamos autenticação com cookies HTTP-only, senhas hasheadas com bcrypt e conexões TLS/SSL. Não vendemos seus dados e você pode excluir sua conta a qualquer momento.',
  },
  {
    icon: DeviceMobile,
    accent: 'var(--accent-primary)',
    bg: 'var(--accent-primary-dim)',
    question: 'Posso usar no celular?',
    answer:
      'Sim! O CopaTracker26 é um PWA (Progressive Web App). Acesse pelo navegador do celular, adicione à tela inicial e use como um app nativo, inclusive offline.',
  },
  {
    icon: CreditCard,
    accent: 'var(--accent-warm)',
    bg: 'var(--accent-warm-dim)',
    question: 'Como funciona o pagamento?',
    answer:
      'Os pagamentos são processados via Mercado Pago, uma das plataformas mais seguras da América Latina. Aceitamos cartão de crédito, PIX e outras formas. Não armazenamos dados de cartão.',
  },
  {
    icon: Envelope,
    accent: 'var(--accent-info)',
    bg: 'var(--accent-info-dim)',
    question: 'Como entro em contato para suporte?',
    answer:
      'Envie um email para cristianstoe@copatracker.app ou use o formulário na página de Contato. Respondemos o mais rápido possível.',
  },
]

function FaqItem({ faq, index }: { faq: typeof faqs[0]; index: number }) {
  const [isOpen, setIsOpen] = useState(false)
  const Icon = faq.icon

  return (
    <motion.div
      variants={fadeUp}
      custom={index}
      className="glass-card rounded-xl overflow-hidden"
    >
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center gap-4 p-5 text-left transition-colors hover:bg-[var(--bg-hover)]"
      >
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: faq.bg, color: faq.accent }}
        >
          <Icon size={20} weight="fill" />
        </div>
        <span className="flex-1 font-medium text-sm" style={{ color: 'var(--text-primary)' }}>
          {faq.question}
        </span>
        <motion.div
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ duration: 0.2 }}
        >
          <CaretDown size={16} style={{ color: 'var(--text-muted)' }} />
        </motion.div>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-5 pt-0 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {faq.answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function HelpPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div className="max-w-2xl mx-auto px-4 pt-5 pb-5">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex items-center gap-3 mb-2"
        >
          <button
            onClick={() => navigate(-1)}
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
            style={{
              backgroundColor: 'var(--bg-raised)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-muted)',
            }}
          >
            <ArrowLeft size={16} />
          </button>
          <h1
            className="text-xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
          >
            Central de Ajuda
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="text-sm mb-8 ml-11"
          style={{ color: 'var(--text-muted)' }}
        >
          Respostas para as perguntas mais comuns
        </motion.p>

        {/* FAQ List */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="space-y-3"
        >
          {faqs.map((faq, i) => (
            <FaqItem key={faq.question} faq={faq} index={i} />
          ))}
        </motion.div>

        {/* Contact CTA */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 glass-card rounded-xl p-6 text-center"
        >
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
            style={{ backgroundColor: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}
          >
            <Question size={24} weight="fill" />
          </div>
          <h3 className="font-semibold mb-2" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            Não encontrou o que procurava?
          </h3>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Nossa equipe está pronta para ajudar.
          </p>
          <button
            onClick={() => navigate('/contact')}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--text-inverse)',
            }}
          >
            Falar com Suporte
          </button>
        </motion.div>
      </div>
    </div>
  )
}
