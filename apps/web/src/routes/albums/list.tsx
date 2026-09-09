import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Crown, Plus, UsersThree, Books } from '@phosphor-icons/react'
import { useAuth } from '../../contexts/AuthContext'
import { albumApi } from '../../lib/api'
import Toast from '../../components/ui/toast'
import LoadingSpinner from '../../components/ui/loading-spinner'
import UserMenu from '../../components/ui/user-menu'

/* ─── Stitch tokens ─── */
const C = {
  bgPage:       '#050505',
  primary:      '#4edea3',
  primaryContainer: '#10b981',
  onPrimary:    '#003824',
  secondary:    '#ffb95f',
  secondaryContainer: '#ee9800',
  onSecondary:  '#2a1700',
  info:         '#3b82f6',
  onSurfaceVar: '#bbcabf',
  onBackground: '#e5e2e1',
  surfaceHigh:  '#2a2a2a',
  border:       '#252525',
  textDim:      '#525252',
  textMuted:    '#a3a3a3',
} as const

interface Album {
  id: number
  name: string
  role: string
  progress?: {
    obtained: number
    totalMain: number
    percent: number
  }
}

/* Helper: gradiente por progresso */
function getCardGradient(percent: number): string {
  if (percent >= 75) {
    return `linear-gradient(135deg, #101010 0%, rgba(78, 222, 163, 0.10) 100%)`
  }
  if (percent >= 25) {
    return `linear-gradient(135deg, #101010 0%, rgba(78, 222, 163, 0.05) 100%)`
  }
  return `linear-gradient(135deg, #101010 0%, rgba(255, 255, 255, 0.02) 100%)`
}

/* Role badge colors */
function getRoleStyle(role: string) {
  switch (role) {
    case 'owner':
      return { bg: 'rgba(245, 158, 11, 0.12)', color: '#f59e0b', border: 'rgba(245, 158, 11, 0.20)' }
    case 'admin':
      return { bg: 'rgba(78, 222, 163, 0.12)', color: '#4edea3', border: 'rgba(78, 222, 163, 0.20)' }
    default:
      return { bg: 'rgba(59, 130, 246, 0.12)', color: '#3b82f6', border: 'rgba(59, 130, 246, 0.20)' }
  }
}

export default function AlbumsListPage() {
  const { user, loading, logout } = useAuth()
  const navigate = useNavigate()
  const [albums, setAlbums] = useState<Album[]>([])
  const [fetching, setFetching] = useState(true)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editingName, setEditingName] = useState('')
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<number | null>(null)
  const [toast, setToast] = useState('')
  const [actionMenuOpen, setActionMenuOpen] = useState(false)

  useEffect(() => {
    if (!user) {
      setFetching(false)
      return
    }
    albumApi.list()
      .then((data) => setAlbums(data.albums || []))
      .catch(() => setAlbums([]))
      .finally(() => setFetching(false))
  }, [user])

  const handleStartEdit = (album: Album) => {
    setEditingId(album.id)
    setEditingName(album.name)
  }

  const handleSave = async (albumId: number) => {
    if (!editingName.trim()) return
    setSaving(true)
    try {
      await albumApi.update(albumId, { name: editingName.trim() })
      setAlbums((prev) => prev.map((a) => (a.id === albumId ? { ...a, name: editingName.trim() } : a)))
      setEditingId(null)
    } catch (err) {
      console.error('Erro ao renomear:', err)
      setToast('Erro ao renomear álbum')
      setTimeout(() => setToast(''), 2000)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (albumId: number) => {
    if (deletingId === albumId) {
      // Confirmado
      setDeletingId(null)
      try {
        await albumApi.delete(albumId)
        setAlbums((prev) => prev.filter((a) => a.id !== albumId))
      } catch (err) {
        console.error('Erro ao excluir:', err)
        setToast('Não foi possível excluir o álbum')
        setTimeout(() => setToast(''), 2000)
      }
    } else {
      setDeletingId(albumId)
      // Auto-cancela após 3s
      setTimeout(() => setDeletingId((prev) => prev === albumId ? null : prev), 3000)
    }
  }

  const albumActions = [
    {
      label: 'Entrar em álbum',
      description: 'Usar convite',
      icon: UsersThree,
      accent: C.info,
      path: '/albums/join',
    },
    {
      label: 'Criar álbum',
      description: 'Novo controle',
      icon: Books,
      accent: C.primary,
      path: '/albums/create',
    },
  ]

  if (loading || fetching) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ backgroundColor: C.bgPage }}>
        <LoadingSpinner label="Carregando..." />
      </div>
    )
  }

  if (!user) {
    // Redireciona para landing page se não estiver autenticado
    navigate('/landing')
    return null
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: C.bgPage }}>
      <div className="max-w-md mx-auto px-4 pt-5 pb-5 space-y-5">
        {/* ═════ Header ═════ */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex items-center justify-between"
        >
          <h1
            className="text-lg font-semibold tracking-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground }}
          >
            Copa<span style={{ color: C.primary }}>Tracker26</span>
          </h1>
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/premium')}
              className="h-8 px-2.5 rounded-full flex items-center gap-1.5 text-xs font-bold transition-colors"
              style={{
                backgroundColor: 'rgba(245, 158, 11, 0.12)',
                color: C.secondary,
                border: '1px solid rgba(245, 158, 11, 0.20)',
              }}
            >
              <Crown size={14} weight="fill" />
              Premium
            </button>
            {/* User Menu */}
            <UserMenu
              name={user.name}
              image={user.image}
              isAdmin={user.isAdmin}
              onLogout={() => logout().then(() => navigate('/login'))}
              avatarClassName="w-8 h-8 text-xs font-bold"
              avatarStyle={{ backgroundColor: 'rgba(78, 222, 163, 0.12)', color: C.primary, border: `1px solid rgba(78, 222, 163, 0.20)` }}
            />
          </div>
        </motion.div>

        {/* ═════ Título + Resumo ═════ */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.05 }}
        >
          <h2
            className="text-[32px] font-bold leading-tight"
            style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground, letterSpacing: '-0.02em' }}
          >
            Meus Álbuns
          </h2>
          <p className="text-sm mt-1" style={{ color: C.textDim }}>
            {albums.length} álbum{albums.length !== 1 ? 's' : ''}
          </p>
        </motion.div>

        {/* ═════ Lista de Álbuns ═════ */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.1 }}
          className="flex flex-col gap-3"
        >
          {albums.length === 0 ? (
            <div className="text-center py-16">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: 'rgba(78, 222, 163, 0.08)', border: `1px solid ${C.border}` }}
              >
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: C.primary }}>
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
                </svg>
              </div>
              <p className="text-base font-semibold" style={{ color: C.onBackground }}>
                Nenhum álbum ainda
              </p>
              <p className="text-sm mt-1" style={{ color: C.textDim }}>
                Crie um álbum ou entre em um existente
              </p>
              <div className="flex flex-col gap-2 mt-6 max-w-xs mx-auto">
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/albums/create')}
                  className="w-full py-3 rounded-lg text-sm font-semibold"
                  style={{ backgroundColor: C.primary, color: C.onPrimary }}
                >
                  Criar Álbum
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.97 }}
                  onClick={() => navigate('/albums/join')}
                  className="w-full py-3 rounded-lg text-sm font-semibold border"
                  style={{ backgroundColor: 'transparent', color: C.onSurfaceVar, borderColor: C.border }}
                >
                  Entrar em Álbum
                </motion.button>
              </div>
            </div>
          ) : (
            albums.map((album, i) => {
              const progress = album.progress
              const percent = progress?.percent || 0
              const isEditing = editingId === album.id
              const isDeleting = deletingId === album.id
              const roleStyle = getRoleStyle(album.role)

              return (
                <motion.div
                  key={album.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="relative rounded-xl p-4 border transition-colors"
                  style={{
                    background: getCardGradient(percent),
                    borderColor: C.border,
                    borderWidth: '1px',
                  }}
                >
                  {/* Ícone de lápis (editar) */}
                  {!isEditing && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        handleStartEdit(album)
                      }}
                      className="absolute top-3 right-3 z-10 w-7 h-7 rounded-full flex items-center justify-center transition-colors"
                      style={{ backgroundColor: 'rgba(255,255,255,0.04)', color: C.onSurfaceVar }}
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                      </svg>
                    </button>
                  )}

                  {/* Conteúdo principal */}
                  {isEditing ? (
                    <div className="space-y-3">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="w-full bg-transparent text-base font-semibold outline-none"
                        style={{ color: C.onBackground, fontFamily: "'Space Grotesk', sans-serif" }}
                        autoFocus
                      />
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex-1 py-2 rounded-lg text-xs font-semibold border"
                          style={{ color: C.onSurfaceVar, borderColor: C.border }}
                        >
                          Cancelar
                        </button>
                        <button
                          onClick={() => handleSave(album.id)}
                          disabled={saving}
                          className="flex-1 py-2 rounded-lg text-xs font-semibold"
                          style={{ backgroundColor: C.primary, color: C.onPrimary }}
                        >
                          {saving ? '...' : 'Salvar'}
                        </button>
                      </div>
                      <button
                        onClick={() => handleDelete(album.id)}
                        className="w-full py-2 rounded-lg text-xs font-semibold"
                        style={{
                          backgroundColor: isDeleting ? 'rgba(239, 68, 68, 0.20)' : 'rgba(239, 68, 68, 0.08)',
                          color: '#ef4444',
                          border: `1px solid ${isDeleting ? 'rgba(239, 68, 68, 0.40)' : 'rgba(239, 68, 68, 0.15)'}`,
                        }}
                      >
                        {isDeleting ? 'Toque novamente para confirmar exclusão' : 'Excluir álbum'}
                      </button>
                    </div>
                  ) : (
                    <div
                      className="cursor-pointer"
                      onClick={() => navigate(`/albums/${album.id}/dashboard`)}
                    >
                      <div className="flex items-center justify-between mb-3 pr-8">
                        <h3
                          className="text-lg font-semibold truncate"
                          style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.onBackground }}
                        >
                          {album.name}
                        </h3>
                        <span
                          className="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: roleStyle.bg,
                            color: roleStyle.color,
                            border: `1px solid ${roleStyle.border}`,
                          }}
                        >
                          {album.role === 'owner' ? 'Dono' : album.role === 'admin' ? 'Admin' : 'Membro'}
                        </span>
                      </div>

                      {progress ? (
                        <div className="space-y-2">
                          <div className="flex items-end justify-between">
                            <div className="text-right">
                              <span
                                className="text-2xl font-bold leading-none"
                                style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.primary }}
                              >
                                {progress.percent}%
                              </span>
                            </div>
                            <span className="text-xs" style={{ color: C.textDim }}>
                              {progress.obtained} / {progress.totalMain}
                            </span>
                          </div>
                          <div className="w-full h-1 rounded-full overflow-hidden" style={{ backgroundColor: C.border }}>
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${progress.percent}%`,
                                backgroundColor: C.primary,
                                transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs" style={{ color: C.textDim }}>Carregando progresso...</p>
                      )}
                    </div>
                  )}
                </motion.div>
              )
            })
          )}
        </motion.div>
      </div>

      {/* ═════ FAB Actions ═════ */}
      {albums.length > 0 && (
        <div className="fixed bottom-6 right-4 z-40">
          <AnimatePresence>
            {actionMenuOpen && (
              <>
                <motion.button
                  type="button"
                  aria-label="Fechar ações"
                  className="fixed inset-0 z-0 cursor-default bg-transparent"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setActionMenuOpen(false)}
                />
                <motion.div
                  initial={{ opacity: 0, y: 14, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                  className="absolute bottom-16 right-0 z-10 w-[218px] overflow-hidden rounded-2xl"
                  style={{
                    backgroundColor: 'rgba(16, 16, 16, 0.96)',
                    border: `1px solid ${C.border}`,
                    boxShadow: '0 18px 44px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.05)',
                    backdropFilter: 'blur(14px)',
                  }}
                >
                  <div className="px-3 py-2.5 border-b" style={{ borderColor: C.border }}>
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em]" style={{ color: C.textMuted }}>
                      Adicionar
                    </p>
                  </div>
                  <div className="p-1.5">
                    {albumActions.map((action, index) => {
                      const Icon = action.icon
                      return (
                        <motion.button
                          key={action.path}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: 8 }}
                          transition={{ delay: index * 0.035, type: 'spring', stiffness: 360, damping: 28 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setActionMenuOpen(false)
                            navigate(action.path)
                          }}
                          className="group flex w-full items-center gap-3 rounded-xl px-2.5 py-2.5 text-left transition-colors"
                          style={{ color: C.onSurfaceVar }}
                          onMouseEnter={(event) => {
                            event.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.045)'
                          }}
                          onMouseLeave={(event) => {
                            event.currentTarget.style.backgroundColor = 'transparent'
                          }}
                        >
                          <span
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                            style={{
                              backgroundColor: `${action.accent}20`,
                              color: action.accent,
                              border: `1px solid ${action.accent}33`,
                            }}
                          >
                            <Icon size={18} weight="bold" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-bold leading-tight" style={{ color: C.onBackground }}>
                              {action.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-tight" style={{ color: C.textMuted }}>
                              {action.description}
                            </span>
                          </span>
                        </motion.button>
                      )
                    })}
                  </div>
                </motion.div>
              </>
            )}
          </AnimatePresence>
          <motion.button
            whileTap={{ scale: 0.92 }}
            animate={{ rotate: actionMenuOpen ? 45 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            onClick={() => setActionMenuOpen((prev) => !prev)}
            className="relative z-20 w-14 h-14 rounded-full flex items-center justify-center shadow-lg"
            style={{
              backgroundColor: actionMenuOpen ? C.surfaceHigh : C.primary,
              color: actionMenuOpen ? C.onBackground : C.onPrimary,
              border: `1px solid ${actionMenuOpen ? C.border : 'rgba(78, 222, 163, 0.35)'}`,
              boxShadow: actionMenuOpen ? '0 12px 30px rgba(0,0,0,0.28)' : '0 14px 34px rgba(78,222,163,0.22)',
            }}
            aria-expanded={actionMenuOpen}
            aria-label={actionMenuOpen ? 'Fechar ações de álbum' : 'Abrir ações de álbum'}
          >
            <Plus size={25} weight="bold" />
          </motion.button>
        </div>
      )}

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </div>
  )
}
