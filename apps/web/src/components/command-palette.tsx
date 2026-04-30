import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'

interface CommandPaletteProps {
  albumId?: number
}

export default function CommandPalette({ albumId }: CommandPaletteProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const commands = [
    ...(albumId ? [
      { label: 'Dashboard', action: () => navigate(`/albums/${albumId}/dashboard`) },
      { label: 'Checklist', action: () => navigate(`/albums/${albumId}/checklist`) },
      { label: 'Faltantes', action: () => navigate(`/albums/${albumId}/missing`) },
      { label: 'Repetidas', action: () => navigate(`/albums/${albumId}/duplicates`) },
      { label: 'Histórico', action: () => navigate(`/albums/${albumId}/history`) },
      { label: 'Estatísticas', action: () => navigate(`/albums/${albumId}/sections`) },
      { label: 'Membros', action: () => navigate(`/albums/${albumId}/members`) },
    ] : []),
    { label: 'Meus Álbuns', action: () => navigate('/') },
    { label: 'Criar Álbum', action: () => navigate('/albums/create') },
    { label: 'Entrar em Álbum', action: () => navigate('/albums/join') },
  ]

  const filtered = query.trim()
    ? commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault()
      setOpen((prev) => !prev)
    }
    if (e.key === 'Escape') {
      setOpen(false)
    }
  }, [])

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus()
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[200] flex items-start justify-center pt-[20vh] px-4"
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
            className="relative w-full max-w-md bg-[var(--bg-raised)] rounded-[var(--radius-xl)] border border-[var(--border-default)] shadow-[var(--shadow-lg)] overflow-hidden"
          >
            <div className="flex items-center gap-3 p-4 border-b border-[var(--border-subtle)]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-[var(--text-muted)]">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Onde você quer ir?"
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] font-mono">
                ESC
              </kbd>
            </div>
            <div className="max-h-[300px] overflow-y-auto py-2">
              {filtered.length === 0 ? (
                <p className="px-4 py-3 text-sm text-[var(--text-muted)]">Nenhum resultado</p>
              ) : (
                filtered.map((cmd, i) => (
                  <button
                    key={cmd.label}
                    onClick={() => {
                      cmd.action()
                      setOpen(false)
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] transition-colors flex items-center justify-between focus:outline-none"
                  >
                    <span>{cmd.label}</span>
                    {i === 0 && query.trim() && (
                      <span className="text-[10px] text-[var(--text-muted)]">Enter</span>
                    )}
                  </button>
                ))
              )}
            </div>
            <div className="px-4 py-2 border-t border-[var(--border-subtle)] flex items-center gap-4 text-[10px] text-[var(--text-muted)]">
              <span>↑↓ navegar</span>
              <span>↵ selecionar</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
