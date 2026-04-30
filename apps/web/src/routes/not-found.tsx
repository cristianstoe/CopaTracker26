import { useNavigate } from 'react-router-dom'
import Button from '../components/ui/button'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-20 h-20 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center mb-6">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
          <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
          <line x1="12" y1="9" x2="12" y2="13"/>
          <line x1="12" y1="17" x2="12.01" y2="17"/>
        </svg>
      </div>
      <h1 className="text-4xl font-display text-[var(--text-primary)] tracking-wider mb-2">404</h1>
      <p className="text-base text-[var(--text-secondary)] mb-1">Página não encontrada</p>
      <p className="text-sm text-[var(--text-muted)] mb-8 max-w-xs">A página que você procura não existe ou foi movida.</p>
      <Button variant="primary" onClick={() => navigate('/')}>
        Voltar ao início
      </Button>
    </div>
  )
}
