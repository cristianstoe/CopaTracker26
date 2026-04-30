import { BrowserRouter, Routes, Route, useNavigate, useParams } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import LoginPage from './routes/login'
import RegisterPage from './routes/register'
import LandingPage from './routes/landing'
import CreateAlbumPage from './routes/albums/create'
import JoinAlbumPage from './routes/albums/join'
import AlbumMembersPage from './routes/albums/members'
import ChecklistPage from './routes/checklist'
import OwnedPage from './routes/owned'
import MissingPage from './routes/missing'
import DuplicatesPage from './routes/duplicates'
import DashboardPage from './routes/dashboard'
import HistoryPage from './routes/history'
import SectionsPage from './routes/sections'
import NotFoundPage from './routes/not-found'
import AlbumLayout from './components/album-layout'
import { albumApi, dashboardApi } from './lib/api'
import { useEffect, useState } from 'react'
import Card from './components/ui/card'
import Badge from './components/ui/badge'
import Button from './components/ui/button'
import EmptyState from './components/ui/empty-state'
import LoadingSpinner from './components/ui/loading-spinner'
import AnimatedBackground from './components/ui/animated-background'
import CommandPalette from './components/command-palette'
import ProgressBar from './components/ui/progress-bar'

interface Album {
  id: number
  name: string
  role: string
}

interface AlbumProgress {
  obtained: number
  totalMain: number
  percent: number
}

function AlbumsListPage() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [albums, setAlbums] = useState<Album[]>([])
  const [fetching, setFetching] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [progressMap, setProgressMap] = useState<Record<number, AlbumProgress>>({})
  const [editingName, setEditingName] = useState<Record<number, string>>({})
  const [saving, setSaving] = useState<Set<number>>(new Set())
  const [deleting, setDeleting] = useState<Set<number>>(new Set())
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)

  useEffect(() => {
    if (!user) {
      setFetching(false)
      return
    }
    albumApi.list()
      .then((data) => {
        const list: Album[] = data.albums || []
        setAlbums(list)
        // Buscar progresso de cada álbum
        list.forEach((album) => {
          dashboardApi.get(album.id)
            .then((dash) => {
              setProgressMap((prev) => ({
                ...prev,
                [album.id]: {
                  obtained: dash.stats?.obtained ?? 0,
                  totalMain: dash.stats?.totalMain ?? 980,
                  percent: dash.stats?.percent ?? 0,
                },
              }))
            })
            .catch(() => {})
        })
      })
      .catch(() => setAlbums([]))
      .finally(() => setFetching(false))
  }, [user])

  const handleSaveName = async (albumId: number) => {
    const newName = editingName[albumId]
    if (!newName || newName.trim() === '') return
    setSaving((prev) => new Set(prev).add(albumId))
    try {
      await albumApi.update(albumId, { name: newName.trim() })
      setAlbums((prev) =>
        prev.map((a) => (a.id === albumId ? { ...a, name: newName.trim() } : a))
      )
      setEditingName((prev) => {
        const next = { ...prev }
        delete next[albumId]
        return next
      })
    } catch (err) {
      console.error('Erro ao renomear:', err)
    } finally {
      setSaving((prev) => {
        const next = new Set(prev)
        next.delete(albumId)
        return next
      })
    }
  }

  const handleDelete = async (albumId: number) => {
    if (confirmDeleteId !== albumId) {
      setConfirmDeleteId(albumId)
      return
    }
    setDeleting((prev) => new Set(prev).add(albumId))
    setConfirmDeleteId(null)
    try {
      await albumApi.delete(albumId)
      setAlbums((prev) => prev.filter((a) => a.id !== albumId))
      setProgressMap((prev) => {
        const next = { ...prev }
        delete next[albumId]
        return next
      })
    } catch (err) {
      console.error('Erro ao excluir:', err)
      alert('Não foi possível excluir o álbum.')
    } finally {
      setDeleting((prev) => {
        const next = new Set(prev)
        next.delete(albumId)
        return next
      })
    }
  }

  if (loading || fetching) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-[var(--bg-base)]">
        <LoadingSpinner label="Carregando..." />
      </div>
    )
  }

  if (!user) {
    return <LandingPage />
  }

  const roleLabel: Record<string, string> = {
    owner: 'Dono',
    admin: 'Admin',
    member: 'Membro',
  }

  const roleVariant: Record<string, 'primary' | 'warm' | 'info'> = {
    owner: 'warm',
    admin: 'primary',
    member: 'info',
  }

  return (
    <div className="min-h-[100dvh] bg-transparent pb-6">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-[var(--bg-base)]/80 backdrop-blur-md border-b border-[var(--border-subtle)]">
        <div className="max-w-md mx-auto px-4 py-3.5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-display text-[var(--accent-primary)] tracking-wider leading-none">CopaTracker26</h1>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 uppercase tracking-widest">Panini World Cup 2026</p>
          </div>
          <div className="flex items-center gap-2">
            {albums.length > 0 && (
              <button
                onClick={() => {
                  setIsEditing((prev) => !prev)
                  setEditingName({})
                }}
                className={[
                  'text-xs font-semibold transition-colors px-2.5 py-1.5 rounded-[var(--radius-sm)] focus:outline-none',
                  isEditing
                    ? 'text-[var(--accent-primary)] bg-[var(--accent-primary-dim)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
                ].join(' ')}
              >
                {isEditing ? 'Concluir' : 'Editar'}
              </button>
            )}
            <button
              onClick={() => logout().then(() => navigate('/login'))}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-secondary)] font-medium transition-colors px-2 py-1 rounded-[var(--radius-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
            >
              Sair
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-md mx-auto px-4 py-5 space-y-6">
        {/* Welcome */}
        <div className="animate-slide-up">
          <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-1.5">Bem-vindo</p>
          <h2 className="text-2xl font-body text-[var(--text-primary)]">{user.name}</h2>
        </div>

        {albums.length === 0 ? (
          <EmptyState
            icon={
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
              </svg>
            }
            title="Nenhum álbum ainda"
            description="Crie um álbum ou entre em um existente para começar a acompanhar suas figurinhas."
            action={
              <div className="flex flex-col gap-2 w-full max-w-xs">
                <Button variant="primary" fullWidth onClick={() => navigate('/albums/create')}>
                  Criar Álbum
                </Button>
                <Button variant="secondary" fullWidth onClick={() => navigate('/albums/join')}>
                  Entrar em Álbum
                </Button>
              </div>
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold">
                Meus Álbuns
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => navigate('/albums/join')}
                  className="text-xs text-[var(--accent-primary)] font-semibold hover:text-[var(--accent-primary-hover)] transition-colors px-1.5 py-0.5 rounded-[var(--radius-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                >
                  Entrar
                </button>
                <span className="text-[var(--border-default)]">·</span>
                <button
                  onClick={() => navigate('/albums/create')}
                  className="text-xs text-[var(--accent-primary)] font-semibold hover:text-[var(--accent-primary-hover)] transition-colors px-1.5 py-0.5 rounded-[var(--radius-sm)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                >
                  Criar
                </button>
              </div>
            </div>

            {albums.map((album, i) => {
              const progress = progressMap[album.id]

              return (
                <Card
                  key={album.id}
                  variant={isEditing ? 'default' : 'interactive'}
                  onClick={isEditing ? undefined : () => navigate(`/albums/${album.id}/dashboard`)}
                  className={`p-4 animate-slide-up stagger-${Math.min(i + 1, 6)}`}
                >
                  <div className="flex items-center justify-between mb-3">
                    {isEditing ? (
                      <div className="flex-1 min-w-0 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingName[album.id] ?? album.name}
                          onChange={(e) =>
                            setEditingName((prev) => ({ ...prev, [album.id]: e.target.value }))
                          }
                          className="flex-1 min-w-0 bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-[var(--radius-md)] px-3 py-2 text-sm text-[var(--text-primary)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                          placeholder="Nome do álbum"
                        />
                        <button
                          onClick={() => handleSaveName(album.id)}
                          disabled={saving.has(album.id)}
                          className="flex-shrink-0 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--accent-primary)] text-[var(--text-inverse)] text-xs font-semibold hover:bg-[var(--accent-primary-hover)] active:scale-95 transition-all disabled:opacity-50"
                        >
                          {saving.has(album.id) ? '...' : 'Salvar'}
                        </button>
                      </div>
                    ) : (
                      <>
                        <h3 className="font-semibold text-[var(--text-primary)] text-base truncate">{album.name}</h3>
                        <Badge variant={roleVariant[album.role] || 'muted'} size="sm">
                          {roleLabel[album.role] || album.role}
                        </Badge>
                      </>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="flex items-center gap-2">
                      {confirmDeleteId === album.id ? (
                        <>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="flex-1 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-hover)] text-[var(--text-secondary)] border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-pressed)] active:scale-95 transition-all"
                          >
                            Cancelar
                          </button>
                          <button
                            onClick={() => handleDelete(album.id)}
                            disabled={deleting.has(album.id)}
                            className="flex-1 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--accent-danger)] text-[var(--text-inverse)] text-xs font-semibold hover:bg-[var(--accent-danger-hover)] active:scale-95 transition-all disabled:opacity-50"
                          >
                            {deleting.has(album.id) ? 'Excluindo...' : 'Confirmar'}
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={() => handleDelete(album.id)}
                          className="flex-1 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--accent-danger-dim)] text-[var(--accent-danger)] border border-[var(--accent-danger)]/20 text-xs font-semibold hover:bg-[var(--accent-danger)]/20 active:scale-95 transition-all"
                        >
                          Excluir álbum
                        </button>
                      )}
                    </div>
                  ) : progress ? (
                    <div className="space-y-1.5">
                      <ProgressBar value={progress.obtained} max={progress.totalMain} size="sm" />
                      <p className="text-xs text-[var(--text-muted)]">
                        {progress.obtained} / {progress.totalMain} · {progress.percent}%
                      </p>
                    </div>
                  ) : (
                    <div className="h-5">
                      <p className="text-xs text-[var(--text-muted)]">Carregando progresso...</p>
                    </div>
                  )}
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

function CommandPaletteWrapper() {
  const { id } = useParams<{ id: string }>()
  const albumId = id ? Number(id) : undefined
  return <CommandPalette albumId={albumId} />
}

function App() {
  return (
    <>
      <AnimatedBackground />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<AlbumsListPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/albums/create" element={<CreateAlbumPage />} />
            <Route path="/albums/join" element={<JoinAlbumPage />} />
            <Route path="/albums/:id" element={<AlbumLayout />}>
              <Route path="members" element={<AlbumMembersPage />} />
              <Route path="dashboard" element={<DashboardPage />} />
              <Route path="checklist" element={<ChecklistPage />} />
              <Route path="owned" element={<OwnedPage />} />
              <Route path="missing" element={<MissingPage />} />
              <Route path="duplicates" element={<DuplicatesPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="sections" element={<SectionsPage />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
          <CommandPaletteWrapper />
        </AuthProvider>
      </BrowserRouter>
    </>
  )
}

export default App
