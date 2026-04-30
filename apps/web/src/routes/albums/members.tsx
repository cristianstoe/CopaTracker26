import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { albumApi } from '../../lib/api'
import PageHeader from '../../components/ui/page-header'
import PageShell from '../../components/ui/page-shell'
import Card from '../../components/ui/card'
import Badge from '../../components/ui/badge'
import Button from '../../components/ui/button'
import Toast from '../../components/ui/toast'
import { MembersSkeleton } from '../../components/skeletons'

interface Member {
  id: number
  role: string
  userId: number
  userName: string
  userEmail: string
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
  const { user } = useAuth()
  const [members, setMembers] = useState<Member[]>([])
  const [albumName, setAlbumName] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [showInvite, setShowInvite] = useState(false)
  const [removingMemberId, setRemovingMemberId] = useState<number | null>(null)
  const [toast, setToast] = useState('')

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

  const handleRemove = async (userId: number) => {
    try {
      await albumApi.removeMember(albumId, userId)
      setMembers((prev) => prev.filter((m) => m.userId !== userId))
      setRemovingMemberId(null)
      setToast('Membro removido')
    } catch (err: any) {
      setToast(err.data?.error || 'Erro ao remover membro')
    }
  }

  const handleGenerateInvite = async () => {
    try {
      const res = await albumApi.invite(albumId)
      setInviteCode(res.inviteCode)
      setShowInvite(true)
    } catch (err: any) {
      setToast(err.data?.error || 'Erro ao gerar convite')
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

  return (
    <PageShell>
      <PageHeader title="Membros" subtitle={albumName} backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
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
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)] truncate">{member.userName}</p>
                  <p className="text-xs text-[var(--text-muted)]">{member.userEmail}</p>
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
