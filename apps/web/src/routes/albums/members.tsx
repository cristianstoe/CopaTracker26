import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '../../contexts/AuthContext'
import { albumApi, getApiErrorMessage } from '../../lib/api'
import PageHeader from '../../components/ui/page-header'
import PageShell from '../../components/ui/page-shell'
import Card from '../../components/ui/card'
import Badge from '../../components/ui/badge'
import Button from '../../components/ui/button'
import Toast from '../../components/ui/toast'
import { MembersSkeleton } from '../../components/skeletons'
import UserAvatar from '../../components/ui/user-avatar'

interface Member {
  id: number
  role: string
  userId: string
  userName: string
  userEmail: string
  userImage: string | null
  joinedAt: string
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

export default function AlbumMembersPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()
  const [members, setMembers] = useState<Member[]>([])
  const [albumName, setAlbumName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [showInvite, setShowInvite] = useState(false)
  const [removingMemberId, setRemovingMemberId] = useState<string | null>(null)
  const [toast, setToast] = useState('')
  const [navigatingToHistory, setNavigatingToHistory] = useState(false)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [albumRes, membersRes] = await Promise.all([
          albumApi.get(albumId),
          albumApi.members(albumId),
        ])
        setAlbumName(albumRes.album.name)
        setMembers(membersRes.members)
      } catch (err: any) {
        setError(err.data?.error || 'Erro ao carregar membros')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [albumId])

  const handleRemove = async (userId: string) => {
    try {
      await albumApi.removeMember(albumId, userId)
      setMembers((prev) => prev.filter((m) => m.userId !== userId))
      setRemovingMemberId(null)
      setToast('Membro removido')
    } catch (err) {
      setToast(getApiErrorMessage(err, 'Erro ao remover membro'))
    }
  }

  const handleGenerateInvite = async () => {
    try {
      const res = await albumApi.invite(albumId)
      setInviteCode(res.inviteCode)
      setShowInvite(true)
    } catch (err) {
      setToast(getApiErrorMessage(err, 'Erro ao gerar convite'))
    }
  }

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteCode)
      setToast('Código copiado!')
    } catch {
      setToast('Erro ao copiar')
    }
  }

  const currentUserRole = members.find((m) => m.userId === user?.id)?.role || ''
  const isAdmin = currentUserRole === 'owner' || currentUserRole === 'admin'

  const handleNavigateToHistory = () => {
    setNavigatingToHistory(true)
    setTimeout(() => {
      navigate(`/albums/${albumId}/history`)
    }, 350)
  }

  return (
    <PageShell>
      <PageHeader title="Membros" subtitle={albumName} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* ═════ Atividades recentes ═════ */}
        <motion.button
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24, delay: 0.05 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleNavigateToHistory}
          disabled={navigatingToHistory}
          className="w-full relative overflow-hidden rounded-xl p-4 text-left group disabled:opacity-70"
          style={{
            background: 'linear-gradient(135deg, rgba(78, 222, 163, 0.07) 0%, rgba(113, 161, 255, 0.05) 100%)',
            border: '1px solid rgba(78, 222, 163, 0.14)',
          }}
        >
          {/* Ambient glow */}
          <div
            className="absolute -right-8 -top-8 w-28 h-28 rounded-full blur-2xl opacity-30 group-hover:opacity-50 transition-opacity duration-500 pointer-events-none"
            style={{ backgroundColor: 'rgba(78, 222, 163, 0.18)' }}
          />
          <div
            className="absolute -left-6 -bottom-6 w-20 h-20 rounded-full blur-2xl opacity-20 group-hover:opacity-35 transition-opacity duration-500 pointer-events-none"
            style={{ backgroundColor: 'rgba(113, 161, 255, 0.15)' }}
          />

          <div className="relative flex items-center gap-4">
            {/* Icon */}
            <motion.div
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'rgba(78, 222, 163, 0.10)', border: '1px solid rgba(78, 222, 163, 0.18)' }}
              animate={navigatingToHistory ? { rotate: [0, 15, -15, 0] } : {}}
              transition={{ repeat: Infinity, duration: 0.8, ease: 'easeInOut' }}
            >
              {navigatingToHistory ? (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#4edea3' }}>
                  <polyline points="23 4 23 10 17 10" />
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
                </svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#4edea3' }}>
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              )}
            </motion.div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold" style={{ color: '#e5e2e1', fontFamily: "'Space Grotesk', sans-serif" }}>
                {navigatingToHistory ? 'Carregando histórico...' : 'Atividades recentes'}
              </p>
              <p className="text-xs mt-0.5" style={{ color: '#a3a3a3', fontFamily: "'Be Vietnam Pro', sans-serif" }}>
                Veja quem adicionou, removeu ou trocou figurinhas
              </p>
            </div>

            {/* Arrow */}
            <AnimatePresence>
              {!navigatingToHistory && (
                <motion.div
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 4 }}
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:bg-[rgba(255,255,255,0.08)]"
                  style={{ backgroundColor: 'rgba(255,255,255,0.04)' }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#a3a3a3' }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Loading bar */}
          <AnimatePresence>
            {navigatingToHistory && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden"
                style={{ backgroundColor: 'rgba(78, 222, 163, 0.12)' }}
              >
                <motion.div
                  className="h-full w-1/3 rounded-full"
                  style={{ backgroundColor: '#4edea3' }}
                  animate={{ x: ['-120%', '340%'] }}
                  transition={{ repeat: Infinity, duration: 0.9, ease: 'linear' }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.button>

        {isAdmin && (
          <div className="space-y-3">
            <Button variant="secondary" fullWidth onClick={handleGenerateInvite}>
              Gerar novo código de convite
            </Button>
            {showInvite && (
              <Card variant="elevated" className="p-4 animate-slide-up">
                <p className="text-xs text-[var(--text-muted)] uppercase tracking-widest font-semibold mb-2">Código de convite</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-[var(--bg-base)] rounded-[var(--radius-md)] px-3 py-2 text-sm font-body text-[var(--accent-primary)] tracking-widest border border-[var(--border-subtle)]">
                    {inviteCode}
                  </code>
                  <Button variant="primary" size="sm" onClick={handleCopyInvite}>
                    Copiar
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}

        {loading ? (
          <MembersSkeleton />
        ) : error ? (
          <div className="rounded-[var(--radius-md)] bg-[var(--accent-danger-dim)] border border-[var(--accent-danger)]/20 p-3 text-sm text-[var(--accent-danger)]">
            {error}
          </div>
        ) : (
          <div className="space-y-2">
            {members.map((member) => (
              <Card key={member.id} variant="default" className="p-3.5 flex items-center justify-between animate-slide-up">
                <div className="min-w-0 flex items-center gap-3">
                  <UserAvatar
                    name={member.userName}
                    image={member.userImage}
                    className="w-9 h-9 text-xs font-bold"
                    style={{
                      backgroundColor: 'rgba(78, 222, 163, 0.10)',
                      border: '1px solid rgba(78, 222, 163, 0.18)',
                      color: '#4edea3',
                    }}
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[var(--text-primary)] truncate">{member.userName}</p>
                    <p className="text-xs text-[var(--text-muted)] truncate">{member.userEmail}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge variant={roleVariant[member.role] || 'muted'} size="sm">{roleLabel[member.role] || member.role}</Badge>
                  {isAdmin && member.role !== 'owner' && (
                    removingMemberId === member.userId ? (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleRemove(member.userId)}
                          className="text-xs text-[var(--accent-danger)] font-semibold px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--accent-danger-dim)] hover:bg-[var(--accent-danger)]/20 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-danger)]/40"
                        >
                          Confirmar
                        </button>
                        <button
                          onClick={() => setRemovingMemberId(null)}
                          className="text-xs text-[var(--text-muted)] px-2 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--bg-hover)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]/40"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setRemovingMemberId(member.userId)}
                        className="text-xs text-[var(--accent-danger)] hover:text-[var(--accent-danger-hover)] px-2 py-1 rounded-[var(--radius-sm)] hover:bg-[var(--accent-danger-dim)] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-danger)]/40"
                      >
                        Remover
                      </button>
                    )
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} />
    </PageShell>
  )
}
