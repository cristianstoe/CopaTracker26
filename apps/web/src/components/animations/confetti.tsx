import { useEffect, useCallback, useState } from 'react'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  size: number
  rotation: number
  rotationSpeed: number
  opacity: number
  gravity: number
  drag: number
}

interface ConfettiProps {
  active: boolean
  originX?: number
  originY?: number
  particleCount?: number
  duration?: number
  onComplete?: () => void
}

const COLORS = [
  '#ffd700',
  '#10b981',
  '#f59e0b',
  '#34d399',
  '#60a5fa',
  '#f472b6',
]

export default function Confetti({
  active,
  originX = 0.5,
  originY = 0.3,
  particleCount = 120,
  duration = 3000,
  onComplete,
}: ConfettiProps) {
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null)

  const fire = useCallback(() => {
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles: Particle[] = []
    const cx = canvas.width * originX
    const cy = canvas.height * originY

    for (let i = 0; i < particleCount; i++) {
      const angle = (Math.random() * Math.PI * 2)
      const velocity = Math.random() * 12 + 4
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - Math.random() * 8,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        size: Math.random() * 6 + 3,
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.3,
        opacity: 1,
        gravity: 0.15 + Math.random() * 0.1,
        drag: 0.98,
      })
    }

    let startTime: number | null = null

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp
      const elapsed = timestamp - startTime
      const progress = elapsed / duration

      if (progress >= 1) {
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        onComplete?.()
        return
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      particles.forEach((p) => {
        p.vx *= p.drag
        p.vy *= p.drag
        p.vy += p.gravity
        p.x += p.vx
        p.y += p.vy
        p.rotation += p.rotationSpeed
        p.opacity = Math.max(0, 1 - progress * progress)

        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.globalAlpha = p.opacity
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6)
        ctx.restore()
      })

      requestAnimationFrame(animate)
    }

    requestAnimationFrame(animate)
  }, [canvas, originX, originY, particleCount, duration, onComplete])

  useEffect(() => {
    if (active && canvas) {
      fire()
    }
  }, [active, canvas, fire])

  if (!active) return null

  return (
    <canvas
      ref={setCanvas}
      className="fixed inset-0 pointer-events-none z-[200]"
      style={{ background: 'transparent' }}
    />
  )
}
