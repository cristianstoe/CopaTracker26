import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowLeft,
  Users,
  Books,
  CurrencyDollar,
  Crown,
  Warning,
  Database,
} from '@phosphor-icons/react'
import { useAuth } from '../contexts/AuthContext'
import { adminApi, type AdminStats, type TimelinePoint, type AdminAlbum, type AdminEvent, type AdminPaymentSummary, type AdminHealth } from '../lib/api'
import Toast from '../components/ui/toast'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

const C = {
  primary: '#4edea3',
  primaryDim: 'rgba(78, 222, 163, 0.12)',
  warm: '#ffb95f',
  warmDim: 'rgba(255, 185, 95, 0.12)',
  info: '#3b82f6',
  infoDim: 'rgba(59, 130, 246, 0.12)',
  danger: '#ef4444',
  dangerDim: 'rgba(239, 68, 68, 0.12)',
  text: '#e5e2e1',
  textSecondary: '#a3a3a3',
  textMuted: '#525252',
  border: '#252525',
  surface: '#111111',
}

const fadeUp = {
  hidden: { opacity: 0, y: 16 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] as const },
  }),
}

type Period = 'today' | '7' | '30' | '90' | 'all'

const periodLabels: Record<Period, string> = {
  today: 'Hoje',
  '7': '7 dias',
  '30': '30 dias',
  '90': '90 dias',
  all: 'Tudo',
}

function KpiCard({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  delay,
}: {
  icon: React.ElementType
  label: string
  value: string
  sub?: string
  accent: string
  delay: number
}) {
  return (
    <motion.div
      variants={fadeUp}
      custom={delay}
      className="glass-card rounded-xl p-5 flex items-start gap-4"
    >
      <div
        className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
        style={{ backgroundColor: `${accent}20`, color: accent }}
      >
        <Icon size={20} weight="fill" />
      </div>
      <div>
        <p className="text-xs font-medium mb-0.5" style={{ color: C.textMuted }}>
          {label}
        </p>
        <p className="text-2xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)', color: C.text }}>
          {value}
        </p>
        {sub && (
          <p className="text-xs mt-0.5" style={{ color: C.textSecondary }}>
            {sub}
          </p>
        )}
      </div>
    </motion.div>
  )
}

function Section({
  title,
  children,
  delay = 0,
}: {
  title: string
  children: React.ReactNode
  delay?: number
}) {
  return (
    <motion.section variants={fadeUp} custom={delay} className="space-y-4">
      <h2 className="text-lg font-semibold" style={{ fontFamily: 'var(--font-display)', color: C.text }}>
        {title}
      </h2>
      {children}
    </motion.section>
  )
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-lg px-3 py-2 text-xs"
      style={{ backgroundColor: C.surface, border: `1px solid ${C.border}`, color: C.text }}
    >
      <p className="font-medium mb-1" style={{ color: C.textSecondary }}>
        {label}
      </p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.value} {p.dataKey === 'count' ? '' : ''}
        </p>
      ))}
    </div>
  )
}

export default function AdminPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null)
  const [period, setPeriod] = useState<Period>('30')
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [usersTimeline, setUsersTimeline] = useState<TimelinePoint[]>([])
  const [eventsTimeline, setEventsTimeline] = useState<TimelinePoint[]>([])
  const [topUsers, setTopUsers] = useState<{ userId: string | null; name: string | null; email: string | null; planStatus: string | null; eventCount: number }[]>([])
  const [recentAlbums, setRecentAlbums] = useState<AdminAlbum[]>([])
  const [recentEvents, setRecentEvents] = useState<AdminEvent[]>([])
  const [payments, setPayments] = useState<AdminPaymentSummary | null>(null)
  const [health, setHealth] = useState<AdminHealth | null>(null)
  const [toast, setToast] = useState('')
  const [loading, setLoading] = useState(true)
  const [backupLoading, setBackupLoading] = useState(false)

  const days = period === 'today' ? 1 : period === 'all' ? 90 : Number(period)

  useEffect(() => {
    if (!user) {
      navigate('/login')
      return
    }

    let cancelled = false

    async function load() {
      try {
        setLoading(true)
        const [s, ut, et, , ra, re, pay, heal] = await Promise.all([
          adminApi.stats(),
          adminApi.usersTimeline(days),
          adminApi.eventsTimeline(days),
          adminApi.users(10, 0),
          adminApi.albums(10, 0),
          adminApi.events(20, 0),
          adminApi.payments(),
          adminApi.health(),
        ])

        if (cancelled) return
        setStats(s)
        setUsersTimeline(ut.timeline)
        setEventsTimeline(et.timeline)
        setTopUsers([]) // will fetch separately
        setRecentAlbums(ra.albums)
        setRecentEvents(re.events)
        setPayments(pay)
        setHealth(heal)
        setIsAdmin(true)
      } catch (err: any) {
        if (err.status === 403) {
          setIsAdmin(false)
        } else {
          setToast(err.message || 'Erro ao carregar dados')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [user, navigate, days])

  // Fetch top users when period changes
  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false
    adminApi
      .users(10, 0)
      .then(() => {
        if (!cancelled) {
          // fetch top users by events
          fetch(`/api/v1/admin/top-users?limit=10&days=${days}`, { credentials: 'include' })
            .then((r) => r.json())
            .then((data) => {
              if (!cancelled) setTopUsers(data.users || [])
            })
            .catch(() => undefined)
        }
      })
      .catch(() => undefined)
    return () => { cancelled = true }
  }, [days, isAdmin])

  const handleBackup = async () => {
    setBackupLoading(true)
    try {
      const res = await adminApi.backup()
      setToast(`Backup criado: ${res.file}`)
    } catch (err: any) {
      setToast(err.message || 'Erro ao criar backup')
    } finally {
      setBackupLoading(false)
      setTimeout(() => setToast(''), 3000)
    }
  }

  const chartData = useMemo(() => {
    const map = new Map<string, { date: string; users: number; events: number }>()
    usersTimeline.forEach((p) => map.set(p.date, { date: p.date, users: p.count, events: 0 }))
    eventsTimeline.forEach((p) => {
      const existing = map.get(p.date)
      if (existing) {
        existing.events = p.count
      } else {
        map.set(p.date, { date: p.date, users: 0, events: p.count })
      }
    })
    return Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date))
  }, [usersTimeline, eventsTimeline])

  if (isAdmin === false) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-base)' }}>
        <div className="text-center space-y-4">
          <Warning size={48} style={{ color: C.danger }} className="mx-auto" />
          <h1 className="text-xl font-bold" style={{ color: C.text }}>
            Acesso negado
          </h1>
          <p className="text-sm" style={{ color: C.textSecondary }}>
            Você não tem permissão para acessar esta área.
          </p>
          <button
            onClick={() => navigate('/')}
            className="px-5 py-2.5 rounded-lg text-sm font-semibold"
            style={{ backgroundColor: C.primary, color: 'var(--text-inverse)' }}
          >
            Voltar
          </button>
        </div>
      </div>
    )
  }

  if (loading || !stats) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center" style={{ backgroundColor: 'var(--bg-base)' }}>
        <div className="w-8 h-8 border-2 border-[var(--accent-primary)] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-[100dvh] pb-24" style={{ backgroundColor: 'var(--bg-base)' }}>
      <div className="max-w-6xl mx-auto px-4 pt-5 pb-5 space-y-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 24 }}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/')}
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
              style={{ backgroundColor: 'var(--bg-raised)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className="text-xl font-bold tracking-tight" style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                Painel Admin
              </h1>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                CopaTracker26 Mission Control
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {(Object.keys(periodLabels) as Period[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                style={{
                  backgroundColor: period === p ? 'var(--accent-primary-dim)' : 'var(--bg-raised)',
                  color: period === p ? 'var(--accent-primary)' : 'var(--text-muted)',
                  border: `1px solid ${period === p ? 'var(--accent-primary-dim)' : 'var(--border-default)'}`,
                }}
              >
                {periodLabels[p]}
              </button>
            ))}
          </div>
        </motion.div>

        {/* KPIs */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <KpiCard
            icon={Users}
            label="Usuários"
            value={String(stats.users.total)}
            sub={`+${stats.users.today} hoje · ${stats.users.thisWeek} esta semana`}
            accent={C.primary}
            delay={0}
          />
          <KpiCard
            icon={Books}
            label="Álbuns"
            value={String(stats.albums.total)}
            sub={`+${stats.albums.today} hoje`}
            accent={C.info}
            delay={1}
          />
          <KpiCard
            icon={Crown}
            label="Premium"
            value={`${stats.users.premiumRate}%`}
            sub={`${stats.users.premium} de ${stats.users.total} usuários`}
            accent={C.warm}
            delay={2}
          />
          <KpiCard
            icon={CurrencyDollar}
            label="Receita"
            value={stats.payments.revenueFormatted}
            sub={`${stats.payments.total} pagamentos`}
            accent={C.primary}
            delay={3}
          />
        </motion.div>

        {/* Charts */}
        <Section title="Atividade ao longo do tempo" delay={0.4}>
          <div className="glass-card rounded-xl p-5">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorUsers" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={C.primary} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={C.primary} stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorEvents" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={C.warm} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={C.warm} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: C.textMuted }}
                    tickFormatter={(v: string) => {
                      const d = new Date(v)
                      return `${d.getDate()}/${d.getMonth() + 1}`
                    }}
                    stroke={C.border}
                  />
                  <YAxis tick={{ fontSize: 11, fill: C.textMuted }} stroke={C.border} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="users"
                    stroke={C.primary}
                    fillOpacity={1}
                    fill="url(#colorUsers)"
                    strokeWidth={2}
                    name="Novos usuários"
                  />
                  <Area
                    type="monotone"
                    dataKey="events"
                    stroke={C.warm}
                    fillOpacity={1}
                    fill="url(#colorEvents)"
                    strokeWidth={2}
                    name="Eventos"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </Section>

        {/* Grid: Top Users + Recent Albums */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Section title="Usuários mais ativos" delay={0.5}>
            <div className="glass-card rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th className="text-left px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                      Usuário
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {topUsers.map((u, i) => (
                    <tr key={u.userId || i} className="transition-colors hover:bg-[var(--bg-hover)]" style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <p style={{ color: C.text }}>{u.name || 'Anônimo'}</p>
                          {u.planStatus === 'premium' && (
                            <span
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"
                              style={{ backgroundColor: C.warmDim, color: C.warm }}
                            >
                              <Crown size={10} weight="fill" />
                              Premium
                            </span>
                          )}
                        </div>
                        <p className="text-xs" style={{ color: C.textMuted }}>
                          {u.email || ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-medium" style={{ color: C.primary }}>
                        {u.eventCount}
                      </td>
                    </tr>
                  ))}
                  {topUsers.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-xs" style={{ color: C.textMuted }}>
                        Nenhum dado para o período selecionado
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Álbuns recentes" delay={0.6}>
            <div className="glass-card rounded-xl overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                    <th className="text-left px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                      Nome
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                      Membros
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {recentAlbums.map((a) => (
                    <tr key={a.id} className="transition-colors hover:bg-[var(--bg-hover)]" style={{ borderBottom: `1px solid ${C.border}` }}>
                      <td className="px-4 py-3">
                        <p style={{ color: C.text }}>{a.name}</p>
                        <p className="text-xs" style={{ color: C.textMuted }}>
                          {new Date(a.createdAt).toLocaleDateString('pt-BR')}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-medium" style={{ color: C.info }}>
                        {a.memberCount}
                      </td>
                    </tr>
                  ))}
                  {recentAlbums.length === 0 && (
                    <tr>
                      <td colSpan={2} className="px-4 py-6 text-center text-xs" style={{ color: C.textMuted }}>
                        Nenhum álbum ainda
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Section>
        </div>

        {/* Events Feed */}
        <Section title="Eventos recentes" delay={0.7}>
          <div className="glass-card rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.border}` }}>
                  <th className="text-left px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                    Tipo
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                    Usuário
                  </th>
                  <th className="text-left px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                    Álbum
                  </th>
                  <th className="text-right px-4 py-3 text-xs font-medium" style={{ color: C.textMuted }}>
                    Hora
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentEvents.map((e) => (
                  <tr key={e.id} className="transition-colors hover:bg-[var(--bg-hover)]" style={{ borderBottom: `1px solid ${C.border}` }}>
                    <td className="px-4 py-3">
                      <span
                        className="inline-block px-2 py-0.5 rounded text-xs font-medium"
                        style={{
                          backgroundColor:
                            e.type === 'sticker_added'
                              ? C.primaryDim
                              : e.type === 'member_joined'
                              ? C.infoDim
                              : C.warmDim,
                          color:
                            e.type === 'sticker_added'
                              ? C.primary
                              : e.type === 'member_joined'
                              ? C.info
                              : C.warm,
                        }}
                      >
                        {e.type}
                      </span>
                    </td>
                    <td className="px-4 py-3" style={{ color: C.textSecondary }}>
                      {e.userName || '—'}
                    </td>
                    <td className="px-4 py-3" style={{ color: C.textSecondary }}>
                      #{e.albumId}
                    </td>
                    <td className="px-4 py-3 text-right text-xs" style={{ color: C.textMuted }}>
                      {new Date(e.createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    </td>
                  </tr>
                ))}
                {recentEvents.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-xs" style={{ color: C.textMuted }}>
                      Nenhum evento recente
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Section>

        {/* Payments */}
        {payments && (
          <Section title="Financeiro" delay={0.8}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="glass-card rounded-xl p-5 space-y-3">
                <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                  Receita aprovada
                </p>
                <p className="text-2xl font-bold" style={{ fontFamily: 'var(--font-display)', color: C.primary }}>
                  {payments.summary.approvedRevenueFormatted}
                </p>
                <p className="text-xs" style={{ color: C.textSecondary }}>
                  {payments.summary.approvedCount} pagamentos
                </p>
              </div>

              <div className="glass-card rounded-xl p-5 space-y-3">
                <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                  Assinaturas
                </p>
                <div className="space-y-1.5">
                  {payments.subscriptions.map((s) => (
                    <div key={s.status} className="flex items-center justify-between text-xs">
                      <span style={{ color: C.textSecondary }}>{s.status}</span>
                      <span className="font-medium" style={{ color: C.text }}>
                        {s.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="glass-card rounded-xl p-5 space-y-3">
                <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                  Pagamentos recentes
                </p>
                <div className="space-y-2">
                  {payments.recent.slice(0, 5).map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-xs">
                      <span style={{ color: C.textSecondary }}>{p.userName || 'Anônimo'}</span>
                      <span className="font-medium" style={{ color: p.status === 'approved' ? C.primary : C.warm }}>
                        R$ {(p.amountCents / 100).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Section>
        )}

        {/* Health & Actions */}
        <Section title="Sistema & Ações" delay={0.9}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {health && (
              <div className="glass-card rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2 h-2 rounded-full"
                    style={{ backgroundColor: health.status === 'ok' ? C.primary : C.danger }}
                  />
                  <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                    Database
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p style={{ color: C.textMuted }}>Users</p>
                    <p className="font-medium" style={{ color: C.text }}>{health.database.users}</p>
                  </div>
                  <div>
                    <p style={{ color: C.textMuted }}>Álbuns</p>
                    <p className="font-medium" style={{ color: C.text }}>{health.database.albums}</p>
                  </div>
                  <div>
                    <p style={{ color: C.textMuted }}>Stickers</p>
                    <p className="font-medium" style={{ color: C.text }}>{health.database.albumStickers}</p>
                  </div>
                  <div>
                    <p style={{ color: C.textMuted }}>Eventos</p>
                    <p className="font-medium" style={{ color: C.text }}>{health.database.events}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="glass-card rounded-xl p-5 space-y-3">
              <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                Ações rápidas
              </p>
              <div className="space-y-2">
                <button
                  onClick={handleBackup}
                  disabled={backupLoading}
                  className="w-full flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50"
                  style={{ backgroundColor: 'var(--bg-raised)', border: '1px solid var(--border-default)', color: C.text }}
                >
                  <Database size={14} />
                  {backupLoading ? 'Criando backup...' : 'Fazer backup'}
                </button>
              </div>
            </div>

            <div className="glass-card rounded-xl p-5 space-y-3">
              <p className="text-xs font-medium" style={{ color: C.textMuted }}>
                Ambiente
              </p>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span style={{ color: C.textSecondary }}>Node</span>
                  <span style={{ color: C.text }}>{health?.environment || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: C.textSecondary }}>Último check</span>
                  <span style={{ color: C.text }}>
                    {health ? new Date(health.timestamp).toLocaleTimeString('pt-BR') : '—'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Section>
      </div>

      <Toast message={toast} visible={!!toast} onDismiss={() => setToast('')} variant="success" />
    </div>
  )
}
