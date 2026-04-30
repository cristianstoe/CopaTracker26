import { useEffect, useState } from 'react'

interface ToastProps {
  message: string
  visible: boolean
  onDismiss?: () => void
  variant?: 'success' | 'error'
}

export default function Toast({ message, visible, onDismiss, variant = 'success' }: ToastProps) {
  const [show, setShow] = useState(false)

  useEffect(() => {
    if (visible) {
      setShow(true)
    } else {
      const t = setTimeout(() => setShow(false), 300)
      return () => clearTimeout(t)
    }
  }, [visible])

  useEffect(() => {
    if (!visible || !onDismiss) return
    const t = setTimeout(() => onDismiss(), 2000)
    return () => clearTimeout(t)
  }, [visible, onDismiss])

  if (!show && !visible) return null

  const bg = variant === 'error' ? 'bg-[var(--accent-danger)]' : 'bg-[var(--accent-primary)]'

  return (
    <div
      className={[
        'fixed bottom-20 left-1/2 -translate-x-1/2 text-[var(--text-inverse)] text-sm px-5 py-2.5 rounded-[var(--radius-lg)] shadow-[var(--shadow-lg)] z-50 font-medium transition-all duration-300',
        bg,
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
      ].join(' ')}
      role="status"
      aria-live="polite"
    >
      {message}
    </div>
  )
}
