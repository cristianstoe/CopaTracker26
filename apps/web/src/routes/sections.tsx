import { useEffect, useState, useMemo } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { sectionApi } from '../lib/api'
import { getFlagSrc } from '../lib/flags'
import PageHeader from '../components/ui/page-header'
import PageShell from '../components/ui/page-shell'
import ProgressBar from '../components/ui/progress-bar'
import { SectionsSkeleton } from '../components/skeletons'
import SearchInput from '../components/ui/search-input'

interface SectionTypeBreakdown {
  total: number
  obtained: number
}

interface SectionStat {
  section: string
  total: number
  obtained: number
  missing: number
  percent: number
  missingCodes: string[]
  types: Record<string, SectionTypeBreakdown>
  hasFoil: boolean
  hasPromo: boolean
}

interface SectionsData {
  album: { id: number; name: string }
  stats: { totalSections: number; completedSections: number }
  teams: SectionStat[]
  specials: SectionStat[]
}

type TabKey = 'teams' | 'specials'

const typeLabels: Record<string, string> = {
  player: 'Jogadores',
  logo: 'Emblema',
  team: 'Time',
  extra: 'Extra',
  special: 'Especial',
}

const typeOrder = ['player', 'logo', 'team', 'extra', 'special']

export default function SectionsPage() {
  const { id } = useParams<{ id: string }>()
  const albumId = Number(id)
  const navigate = useNavigate()
  const { user } = useAuth()

  const [data, setData] = useState<SectionsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] = useState<TabKey>('teams')
  const [expandedSection, setExpandedSection] = useState<string | null>(null)

  useEffect(() => {
    if (!user || !albumId || isNaN(albumId)) return
    setLoading(true)
    sectionApi.list(albumId)
      .then((res) => setData(res))
      .catch((err) => console.error('Erro ao carregar seções:', err))
      .finally(() => setLoading(false))
  }, [user, albumId])

  const sections = activeTab === 'teams' ? data?.teams || [] : data?.specials || []

  const filtered = useMemo(() => {
    if (!search.trim()) return sections
    const q = search.toLowerCase()
    return sections.filter((s) => s.section.toLowerCase().includes(q))
  }, [sections, search])

  const handleToggleExpand = (section: string) => {
    setExpandedSection((prev) => (prev === section ? null : section))
  }

  return (
    <PageShell>
      <PageHeader title={data?.album.name || 'Álbum'} subtitle="Estatísticas por Seção" backTo={`/albums/${albumId}/dashboard`} />

      <div className="max-w-md mx-auto px-4 py-4 space-y-4">
        {/* Search */}
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Buscar seção..."
        />

        {/* Tabs */}
        <div className="flex rounded-[var(--radius-md)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-1">
          {[
            { key: 'teams' as TabKey, label: `Seleções (${data?.teams.length ?? 0})` },
            { key: 'specials' as TabKey, label: `Especiais (${data?.specials.length ?? 0})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={[
                'flex-1 text-xs font-semibold py-2 rounded-[var(--radius-sm)] transition-all',
                activeTab === tab.key
                  ? 'bg-[var(--bg-raised)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
              ].join(' ')}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Results count */}
        <p className="text-xs text-[var(--text-muted)]">
          {loading ? 'Carregando...' : `${filtered.length} seção(ões)`}
        </p>

        {/* Grid */}
        {loading ? (
          <SectionsSkeleton />
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 animate-fade-in">
            <div className="w-14 h-14 rounded-[var(--radius-xl)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center text-2xl mx-auto mb-4">📊</div>
            <p className="text-sm text-[var(--text-muted)]">Nenhuma seção encontrada.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {filtered.map((sec, i) => {
              const flagSrc = getFlagSrc(sec.section)
              const isExpanded = expandedSection === sec.section
              const isComplete = sec.percent === 100

              return (
                <div
                  key={sec.section}
                  className={[
                    'rounded-[var(--radius-lg)] border bg-[var(--bg-surface)] overflow-hidden transition-all',
                    isComplete
                      ? 'border-[var(--accent-primary)]/30'
                      : 'border-[var(--border-subtle)]',
                    isExpanded ? 'col-span-2' : '',
                    'animate-card-enter',
                  ].join(' ')}
                  style={{ animationDelay: `${Math.min(i * 30, 600)}ms` }}
                >
                  {/* Card header — clicável */}
                  <button
                    onClick={() => handleToggleExpand(sec.section)}
                    className="w-full text-left p-3.5 focus:outline-none"
                  >
                    <div className="flex items-center gap-3">
                      {/* Flag or icon */}
                      <div className="flex-shrink-0 w-10 h-10 rounded-[var(--radius-md)] bg-[var(--bg-raised)] border border-[var(--border-subtle)] flex items-center justify-center overflow-hidden">
                        {flagSrc ? (
                          <img src={flagSrc} alt="" className="w-6 h-6 rounded-full object-cover" draggable={false} />
                        ) : (
                          <span className="text-lg">🏆</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{sec.section}</p>
                        <div className="mt-1">
                          <ProgressBar value={sec.obtained} max={sec.total} size="sm" />
                        </div>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className={[
                          'text-lg font-display tracking-wide',
                          isComplete ? 'text-[var(--accent-primary)]' : 'text-[var(--text-primary)]',
                        ].join(' ')}>
                          {sec.percent}<span className="text-xs text-[var(--text-muted)]">%</span>
                        </p>
                      </div>
                    </div>

                    {/* Mini stats row */}
                    <div className="flex items-center gap-3 mt-2.5 text-xs text-[var(--text-muted)]">
                      <span>{sec.obtained}/{sec.total} coladas</span>
                      {sec.missing > 0 && (
                        <span className="text-[var(--accent-danger)]">{sec.missing} faltando</span>
                      )}
                      {isComplete && (
                        <span className="text-[var(--accent-primary)] font-semibold">✓ Completo</span>
                      )}
                    </div>
                  </button>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="border-t border-[var(--border-subtle)] p-3.5 space-y-3 animate-slide-up">
                      {/* Type breakdown */}
                      <div className="space-y-1.5">
                        {typeOrder
                          .filter((t) => sec.types[t])
                          .map((t) => {
                            const b = sec.types[t]
                            return (
                              <div key={t} className="flex items-center justify-between text-xs">
                                <span className="text-[var(--text-muted)]">{typeLabels[t] || t}</span>
                                <span className={b.obtained === b.total ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-secondary)]'}>
                                  {b.obtained}/{b.total}
                                </span>
                              </div>
                            )
                          })}
                      </div>

                      {/* Missing codes */}
                      {sec.missingCodes.length > 0 && (
                        <div>
                          <p className="text-xs text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-2">Faltantes</p>
                          <div className="flex flex-wrap gap-1.5">
                            {sec.missingCodes.map((code) => (
                              <span
                                key={code}
                                className="inline-flex items-center px-2 py-1 rounded-[var(--radius-sm)] bg-[var(--accent-danger-dim)] text-[var(--accent-danger)] text-xs font-bold border border-[var(--accent-danger)]/10"
                              >
                                {code}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Go to checklist filtered */}
                      <button
                        onClick={() => navigate(`/albums/${albumId}/checklist?section=${encodeURIComponent(sec.section)}`)}
                        className="w-full text-center text-xs text-[var(--accent-primary)] font-semibold hover:text-[var(--accent-primary-hover)] transition-colors py-2 rounded-[var(--radius-sm)] bg-[var(--accent-primary-dim)] border border-[var(--accent-primary)]/10"
                      >
                        Ver no checklist
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </PageShell>
  )
}
