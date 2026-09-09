import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Gear, SignOut, Shield } from '@phosphor-icons/react'
import UserAvatar from './user-avatar'

interface UserMenuProps {
  name?: string | null
  image?: string | null
  isAdmin?: boolean
  onLogout: () => void
  avatarStyle?: React.CSSProperties
  avatarClassName?: string
}

export default function UserMenu({ name, image, isAdmin = false, onLogout, avatarStyle, avatarClassName }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-full transition-transform active:scale-95"
      >
        <UserAvatar
          name={name}
          image={image}
          className={avatarClassName || 'w-8 h-8 text-xs font-bold'}
          style={avatarStyle || { backgroundColor: 'rgba(78, 222, 163, 0.12)', color: '#4edea3', border: '1px solid rgba(78, 222, 163, 0.20)' }}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-full mt-2 w-48 rounded-xl overflow-hidden z-50"
            style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-lg)',
            }}
          >
            <div className="p-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
              <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                {name || 'Usuário'}
              </p>
            </div>

            <div className="p-1.5">
              <button
                onClick={() => {
                  setIsOpen(false)
                  navigate('/settings')
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <Gear size={16} style={{ color: 'var(--text-muted)' }} />
                Configurações
              </button>

              {isAdmin && (
                <button
                  onClick={() => {
                    setIsOpen(false)
                    navigate('/admin')
                  }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left hover:bg-[var(--bg-hover)]"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  <Shield size={16} />
                  Painel Admin
                </button>
              )}

              <button
                onClick={() => {
                  setIsOpen(false)
                  onLogout()
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors text-left hover:bg-[var(--bg-hover)]"
                style={{ color: 'var(--accent-danger)' }}
              >
                <SignOut size={16} />
                Sair
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
