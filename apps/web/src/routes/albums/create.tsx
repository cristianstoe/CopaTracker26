import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { albumApi, getApiErrorMessage } from '../../lib/api'
import { trackTikTokEvent } from '../../lib/tracking'
import Button from '../../components/ui/button'
import InputField from '../../components/ui/input-field'
import PageHeader from '../../components/ui/page-header'
import PageShell from '../../components/ui/page-shell'

export default function CreateAlbumPage() {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await albumApi.create({ name })
      trackTikTokEvent('CreateAlbum', { content_name: 'first_album' })
      navigate('/')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao criar álbum'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageShell>
      <PageHeader title="Novo Álbum" backTo="/" />

      <div className="max-w-md mx-auto px-4 py-6 space-y-6 animate-fade-in">
        <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Crie um álbum para acompanhar seu progresso na coleção da Copa 2026.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-[var(--radius-md)] bg-[var(--accent-danger-dim)] border border-[var(--accent-danger)]/20 p-3 text-sm text-[var(--accent-danger)] animate-slide-up">
                {error}
              </div>
            )}

            <InputField
              id="name"
              label="Nome do álbum"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Ex: Copa 2026 - Cristian e Irmão"
              autoFocus
            />

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting ? 'Criando...' : 'Criar Álbum'}
            </Button>
          </form>
        </div>
      </div>
    </PageShell>
  )
}
