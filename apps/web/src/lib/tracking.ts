type TikTokEventValue =
  | string
  | number
  | boolean
  | string[]
  | Array<Record<string, string | number | boolean | undefined>>
  | undefined

type TikTokEventParams = Record<string, TikTokEventValue>

type TikTokQueue = unknown[] & {
  page?: () => void
  track?: (event: string, params?: TikTokEventParams, options?: { event_id?: string }) => void
  load?: (pixelId: string) => void
  methods?: string[]
  setAndDefer?: (target: TikTokQueue, method: string) => void
  instance?: (id: string) => TikTokQueue
  identify?: (...args: unknown[]) => void
  instances?: (...args: unknown[]) => void
  debug?: (...args: unknown[]) => void
  on?: (...args: unknown[]) => void
  off?: (...args: unknown[]) => void
  once?: (...args: unknown[]) => void
  ready?: (...args: unknown[]) => void
  alias?: (...args: unknown[]) => void
  group?: (...args: unknown[]) => void
  enableCookie?: (...args: unknown[]) => void
  disableCookie?: (...args: unknown[]) => void
  holdConsent?: (...args: unknown[]) => void
  revokeConsent?: (...args: unknown[]) => void
  grantConsent?: (...args: unknown[]) => void
  _i?: Record<string, TikTokQueue & { _u?: string }>
  _t?: Record<string, number>
  _o?: Record<string, Record<string, unknown>>
}

declare global {
  interface Window {
    ttq?: TikTokQueue & unknown[]
  }
}

const ATTRIBUTION_KEY = 'copatracker_attribution'
const ATTRIBUTION_PARAMS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_id',
  'utm_content',
  'utm_term',
  'ttclid',
]

let pixelLoaded = false

function getPixelId() {
  return import.meta.env.VITE_TIKTOK_PIXEL_ID?.trim()
}

function getEventId(event: string) {
  const randomId = crypto.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `ct26.${event}.${randomId}`
}

export function persistAttribution(search = window.location.search) {
  const params = new URLSearchParams(search)
  const attribution: Record<string, string> = {}

  ATTRIBUTION_PARAMS.forEach((key) => {
    const value = params.get(key)
    if (value) attribution[key] = value
  })

  if (!Object.keys(attribution).length) return

  try {
    const previous = JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) || '{}') as Record<string, string>
    localStorage.setItem(
      ATTRIBUTION_KEY,
      JSON.stringify({
        ...previous,
        ...attribution,
        landing_path: window.location.pathname,
        captured_at: new Date().toISOString(),
      })
    )
  } catch {
    // Tracking must never block the app.
  }
}

export function getStoredAttribution() {
  try {
    return JSON.parse(localStorage.getItem(ATTRIBUTION_KEY) || '{}') as Record<string, string>
  } catch {
    return {}
  }
}

export function loadTikTokPixel() {
  const pixelId = getPixelId()
  if (!pixelId || pixelLoaded || typeof window === 'undefined') return

  pixelLoaded = true

  /* TikTok Pixel base loader. Kept local so the app can be deployed without GTM. */
  ;(function (w: Window, d: Document, t: string) {
    const win = w as Window & Record<string, TikTokQueue | undefined>
    const ttq = (win[t] = win[t] || ([] as unknown[] as TikTokQueue))
    ttq.methods = [
      'page',
      'track',
      'identify',
      'instances',
      'debug',
      'on',
      'off',
      'once',
      'ready',
      'alias',
      'group',
      'enableCookie',
      'disableCookie',
      'holdConsent',
      'revokeConsent',
      'grantConsent',
    ]
    ttq.setAndDefer = function (target: TikTokQueue & unknown[], method: string) {
      ;(target as TikTokQueue & Record<string, unknown>)[method] = function (...args: unknown[]) {
        target.push([method, ...args])
      }
    }
    for (let i = 0; i < ttq.methods.length; i += 1) {
      ttq.setAndDefer(ttq, ttq.methods[i])
    }
    ttq.instance = function (id: string) {
      const instance = ttq._i?.[id] || []
      for (let i = 0; i < ttq.methods!.length; i += 1) {
        ttq.setAndDefer!(instance as TikTokQueue, ttq.methods![i])
      }
      return instance as TikTokQueue
    }
    ttq.load = function (id: string) {
      const script = d.createElement('script')
      script.type = 'text/javascript'
      script.async = true
      script.src = 'https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=' + id + '&lib=ttq'
      const firstScript = d.getElementsByTagName('script')[0]
      firstScript.parentNode?.insertBefore(script, firstScript)
      ttq._i = ttq._i || {}
      ttq._i[id] = []
      ttq._i[id]._u = script.src
      ttq._t = ttq._t || {}
      ttq._t[id] = Number(new Date())
      ttq._o = ttq._o || {}
      ttq._o[id] = {}
    }
  })(window, document, 'ttq')

  window.ttq?.load?.(pixelId)
  window.ttq?.page?.()
}

export function trackTikTokEvent(event: string, params: TikTokEventParams = {}) {
  if (!getPixelId() || typeof window === 'undefined') return

  persistAttribution()
  window.ttq?.track?.(
    event,
    {
      ...getStoredAttribution(),
      ...params,
    },
    { event_id: getEventId(event) }
  )
}
