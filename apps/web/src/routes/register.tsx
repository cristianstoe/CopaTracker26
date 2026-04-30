import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../contexts/AuthContext'
import Button from '../components/ui/button'
import InputField from '../components/ui/input-field'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.1,
    },
  },
} as const

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      type: 'spring' as const,
      stiffness: 300,
      damping: 24,
    },
  },
} as const

export default function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register(name, email, password)
      navigate('/')
    } catch (err: any) {
      setError(err.data?.error || 'Falha no cadastro')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-[100dvh] flex items-center justify-center p-5 bg-transparent">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="w-full max-w-sm space-y-8"
      >
        <motion.div variants={itemVariants} className="text-center space-y-3">
          <h1 className="text-4xl font-display text-[var(--accent-primary)] tracking-wider">CopaTracker26</h1>
          <p className="text-[var(--text-muted)] text-sm">Crie sua conta e comece a colecionar</p>
        </motion.div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <motion.div
              variants={itemVariants}
              className="rounded-[var(--radius-md)] bg-[var(--accent-danger-dim)] border border-[var(--accent-danger)]/20 p-3 text-sm text-[var(--accent-danger)]"
            >
              {error}
            </motion.div>
          )}

          <motion.div variants={itemVariants}>
            <InputField
              id="name"
              label="Nome"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Seu nome"
              autoComplete="name"
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <InputField
              id="email"
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="seu@email.com"
              autoComplete="email"
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <InputField
              id="password"
              label="Senha"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              placeholder="••••••"
              autoComplete="new-password"
            />
          </motion.div>

          <motion.div variants={itemVariants}>
            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting ? 'Criando conta...' : 'Criar conta'}
            </Button>
          </motion.div>
        </form>

        <motion.p variants={itemVariants} className="text-center text-sm text-[var(--text-muted)]">
          Já tem conta?{' '}
          <Link to="/login" className="text-[var(--accent-primary)] font-semibold hover:text-[var(--accent-primary-hover)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40 rounded-sm">
            Entrar
          </Link>
        </motion.p>
      </motion.div>
    </div>
  )
}
