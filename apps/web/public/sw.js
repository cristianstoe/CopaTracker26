/**
 * CopaTracker Service Worker
 * Cache-first for static assets, network-first for API and navigation
 */

const CACHE_VERSION = 'v2'  // Bump this on every major deploy
const STATIC_CACHE = `copatracker-static-${CACHE_VERSION}`
const API_CACHE = `copatracker-api-${CACHE_VERSION}`

const STATIC_EXTENSIONS = [
  '.js', '.css', '.woff', '.woff2', '.svg', '.png', '.jpg', '.jpeg', '.webp'
]

const API_PREFIX = '/api'

// Assets to pre-cache on install
const PRECACHE_ASSETS = [
  '/',
  '/manifest.json',
  '/new-logo.png',
  '/icon-180.png',
  '/icon-192.png',
  '/icon-512.png'
]

/* ───────────────────────────────────────────
   Install: pre-cache essential assets
   ─────────────────────────────────────────── */
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS)
    }).then(() => {
      return self.skipWaiting()
    })
  )
})

/* ───────────────────────────────────────────
   Activate: clean up ALL old caches
   ─────────────────────────────────────────── */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => {
            return name.startsWith('copatracker-') && name !== STATIC_CACHE && name !== API_CACHE
          })
          .map((name) => caches.delete(name))
      )
    }).then(() => {
      return self.clients.claim()
    })
  )
})

/* ───────────────────────────────────────────
   Fetch: routing strategies
   ─────────────────────────────────────────── */
self.addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)

  // Skip non-GET requests
  if (request.method !== 'GET') return

  // Skip cross-origin requests
  if (url.origin !== self.location.origin) return

  // API requests: network-first, fallback to cache
  if (url.pathname.startsWith(API_PREFIX)) {
    event.respondWith(networkFirst(request, API_CACHE))
    return
  }

  // Navigation requests (index.html): ALWAYS network-first
  // This ensures users get the latest app version on reload
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, STATIC_CACHE))
    return
  }

  // Static assets: cache-first, fallback to network
  if (isStaticAsset(url.pathname)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE))
    return
  }

  // Everything else: network with cache fallback
  event.respondWith(networkFirst(request, STATIC_CACHE))
})

/* ───────────────────────────────────────────
   Strategy: Cache First
   ─────────────────────────────────────────── */
async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName)
  const cached = await cache.match(request)

  if (cached) {
    // Revalidate in background
    fetch(request).then((response) => {
      if (response && response.status === 200) {
        cache.put(request, response)
      }
    }).catch(() => {})
    return cached
  }

  const response = await fetch(request)
  if (response && response.status === 200) {
    cache.put(request, response.clone())
  }
  return response
}

/* ───────────────────────────────────────────
   Strategy: Network First
   ─────────────────────────────────────────── */
async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName)

  try {
    const networkResponse = await fetch(request)
    if (networkResponse && networkResponse.status === 200) {
      cache.put(request, networkResponse.clone())
    }
    return networkResponse
  } catch (error) {
    const cached = await cache.match(request)
    if (cached) return cached
    throw error
  }
}

/* ───────────────────────────────────────────
   Helpers
   ─────────────────────────────────────────── */
function isStaticAsset(pathname) {
  return STATIC_EXTENSIONS.some((ext) => pathname.endsWith(ext))
}
