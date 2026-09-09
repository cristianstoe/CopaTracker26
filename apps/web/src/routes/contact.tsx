import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowLeft, Envelope, GithubLogo, PaperPlaneRight } from '@phosphor-icons/react'
import { useState } from 'react'
import Toast from '../components/ui/toast'

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

export default function ContactPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', message: '' })
  const [toast, setToast] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const subject = encodeURIComponent(`Contato CopaTracker26 - ${form.name}`)
    const body = encodeURIComponent(
      `Nome: ${form.name}\nEmail: ${form.email}\n\nMensagem:\n${form.message}`
    )
    window.location.href = `mailto:cristianstoe@copatracker.app?subject=${subject}&body=${body}`
    setToast('Abrindo seu app de email...')
    setTimeout(() => setToast(''), 3000)
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div className="max-w-2xl mx-auto px-4 pt-5 pb-5">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex items-center gap-3 mb-8"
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
            Contato
          </h1>
        </motion.div>

        {/* Contact Info Cards */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8"
        >
          <a
            href="mailto:cristianstoe@copatracker.app"
            className="glass-card rounded-xl p-5 flex items-center gap-4 transition-colors hover:bg-[var(--bg-hover)]"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-primary-dim)', color: 'var(--accent-primary)' }}
            >
              <Envelope size={20} weight="fill" />
            </div>
            <div>
              <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
                Email
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                cristianstoe@copatracker.app
              </p>
            </div>
          </a>

          <a
            href="https://github.com/cristianstoe/CopaTracker26"
            target="_blank"
            rel="noopener noreferrer"
            className="glass-card rounded-xl p-5 flex items-center gap-4 transition-colors hover:bg-[var(--bg-hover)]"
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--accent-info-dim)', color: 'var(--accent-info)' }}
            >
              <GithubLogo size={20} weight="fill" />
            </div>
            <div>
              <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--text-muted)' }}>
                GitHub
              </p>
              <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
                Ver código-fonte
              </p>
            </div>
          </a>
        </motion.div>

        {/* Form */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0.2}
          className="glass-card rounded-xl p-6"
        >
          <h2 className="text-lg font-semibold mb-1" style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            Envie uma mensagem
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--text-muted)' }}>
            Responderemos o mais rápido possível.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Nome
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                }}
                placeholder="Seu nome"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Email
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                }}
                placeholder="seu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-secondary)' }}>
                Mensagem
              </label>
              <textarea
                required
                rows={5}
                value={form.message}
                onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                className="w-full px-4 py-3 rounded-lg text-sm transition-colors outline-none focus:ring-2 resize-none"
                style={{
                  backgroundColor: 'var(--bg-raised)',
                  border: '1px solid var(--border-default)',
                  color: 'var(--text-primary)',
                  fontFamily: 'var(--font-body)',
                }}
                placeholder="Como podemos ajudar?"
              />
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--text-inverse)',
              }}
            >
              <PaperPlaneRight size={16} weight="fill" />
              Enviar mensagem
            </button>
          </form>
        </motion.div>
      </div>

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </div>
  )
}
