import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { albumApi, getApiErrorMessage } from '../../lib/api'
import Button from '../../components/ui/button'
import InputField from '../../components/ui/input-field'
import PageHeader from '../../components/ui/page-header'
import PageShell from '../../components/ui/page-shell'

export default function JoinAlbumPage() {
  const [inviteCode, setInviteCode] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await albumApi.join(inviteCode.trim().toUpperCase())
      navigate('/')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Erro ao entrar no álbum'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <PageShell>
      <PageHeader title="Entrar em Álbum" backTo="/" />

      <div className="max-w-md mx-auto px-4 py-6 space-y-6 animate-fade-in">
        <div className="rounded-[var(--radius-lg)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-4">
          <p className="text-sm text-[var(--text-muted)]">
            Insira o código de convite que você recebeu para participar de um álbum existente.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-[var(--radius-md)] bg-[var(--accent-danger-dim)] border border-[var(--accent-danger)]/20 p-3 text-sm text-[var(--accent-danger)] animate-slide-up">
                {error}
              </div>
            )}

            <InputField
              id="inviteCode"
              label="Código de convite"
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              required
              placeholder="Ex: A1B2C3D4"
              autoFocus
            />

            <Button type="submit" variant="primary" size="lg" fullWidth disabled={submitting}>
              {submitting ? 'Entrando...' : 'Entrar no Álbum'}
            </Button>
          </form>
        </div>
      </div>
    </PageShell>
  )
}
