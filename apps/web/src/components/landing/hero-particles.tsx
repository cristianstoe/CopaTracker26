'use client'

import { useEffect, useMemo, useState } from 'react'
import Particles, { initParticlesEngine } from '@tsparticles/react'
import { loadSlim } from '@tsparticles/slim'
import type { ISourceOptions } from '@tsparticles/engine'

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches)
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [])
  return reduced
}

function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false)
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])
  return isMobile
}

export default function HeroParticles() {
  const [init, setInit] = useState(false)
  const reducedMotion = useReducedMotion()
  const isMobile = useIsMobile()

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine)
    }).then(() => setInit(true))
  }, [])

  const options: ISourceOptions = useMemo(() => {
    if (reducedMotion) {
      return {
        fullScreen: false,
        particles: {
          number: { value: 0 },
        },
      } as ISourceOptions
    }

    return {
      fullScreen: false,
      fpsLimit: 60,
      particles: {
        color: {
          value: '#10b981',
        },
        links: {
          color: 'rgba(255,255,255,0.06)',
          distance: 120,
          enable: true,
          opacity: 0.1,
          width: 1,
        },
        move: {
          direction: 'none',
          enable: true,
          outModes: {
            default: 'bounce',
          },
          random: true,
          speed: { min: 0.2, max: 0.8 },
          straight: false,
        },
        number: {
          density: {
            enable: true,
            area: 800,
          },
          value: isMobile ? 20 : 45,
        },
        opacity: {
          value: { min: 0.12, max: 0.35 },
        },
        shape: {
          type: 'circle',
        },
        size: {
          value: { min: 1, max: 3 },
        },
      },
      detectRetina: true,
    } as ISourceOptions
  }, [reducedMotion, isMobile])

  if (!init) return null

  return (
    <Particles
      id="hero-particles"
      options={options}
      className="absolute inset-0 z-0 pointer-events-none"
    />
  )
}
