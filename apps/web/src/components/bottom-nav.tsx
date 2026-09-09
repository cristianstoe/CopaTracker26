import { useNavigate, useLocation } from 'react-router-dom'
import { motion } from 'framer-motion'

interface BottomNavProps {
  albumId: number
}

const tabs = [
  { label: 'Início', path: '/dashboard', icon: HomeIcon },
  { label: 'Álbum', path: '/checklist', icon: AlbumIcon },
  { label: 'Faltantes', path: '/missing', icon: MissingIcon },
  { label: 'Repetidas', path: '/duplicates', icon: DuplicateIcon },
]

function HomeIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}

function AlbumIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  )
}

function MissingIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  )
}

function DuplicateIcon({ active }: { active: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.5 : 2} strokeLinecap="round" strokeLinejoin="round">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  )
}

export default function BottomNav({ albumId }: BottomNavProps) {
  const navigate = useNavigate()
  const location = useLocation()

  const activeIndex = tabs.findIndex((tab) =>
    location.pathname === `/albums/${albumId}${tab.path}`
  )

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-base)]/90 backdrop-blur-lg border-t border-[var(--border-subtle)] pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-md mx-auto flex items-center justify-around relative">
        {/* Active indicator pill with glow */}
        {activeIndex >= 0 && (
          <motion.div
            layoutId="activeTabIndicator"
            className="absolute bottom-1.5 h-1 rounded-full bg-[var(--accent-primary)]"
            style={{
              width: '15%',
              left: `${activeIndex * 25 + 5}%`,
              boxShadow: '0 0 8px var(--accent-primary)',
            }}
            transition={{
              type: 'spring',
              stiffness: 400,
              damping: 30,
            }}
          />
        )}

        {tabs.map((tab) => {
          const isActive = location.pathname === `/albums/${albumId}${tab.path}`
          return (
            <motion.button
              key={tab.path}
              onClick={() => {
                if (isActive) {
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                } else {
                  navigate(`/albums/${albumId}${tab.path}`)
                }
              }}
              whileTap={{ scale: 0.9 }}
              className={[
                'flex-1 flex flex-col items-center py-2.5 gap-1 transition-colors',
                isActive ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]',
              ].join(' ')}
            >
              <motion.div
                animate={isActive ? { scale: 1.1, y: -1 } : { scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              >
                <tab.icon active={isActive} />
              </motion.div>
              <span className="text-xs font-semibold tracking-wide">{tab.label}</span>
            </motion.button>
          )
        })}
      </div>
    </nav>
  )
}
