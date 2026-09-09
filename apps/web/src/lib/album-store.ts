import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { stickerApi } from './api'

export interface StickerCatalogItem {
  id: number
  code: string
  title: string
  section: string
  groupName: string | null
  type: string
  team: string | null
  sortOrder: number
  isPromo: boolean
  isFoil: boolean
  isBaseAlbum: boolean
  collectionScope: string
}

export interface AlbumSticker extends StickerCatalogItem {
  quantity: number
  isMissing: boolean
}

export interface AlbumSummary {
  id: number
  name: string
  role?: string
  collectionId?: number
}

export interface AlbumStats {
  totalMain: number
  obtained: number
  missing: number
  duplicates: number
  percent: number
}

export interface SectionProgress {
  section: string
  total: number
  obtained: number
  percent: number
}

interface AlbumCacheEntry {
  albumId: number
  album?: AlbumSummary
  catalog: StickerCatalogItem[]
  quantities: Record<number, number>
  loading: boolean
  refreshing: boolean
  catalogLoadedAt: number
  quantitiesLoadedAt: number
  loadedAt: number
  error?: string
  pending: Record<number, number>
  catalogRequest?: Promise<void>
  quantitiesRequest?: Promise<void>
}

interface PersistedAlbumCache {
  cacheVersion?: string
  album?: AlbumSummary
  catalog: StickerCatalogItem[]
  quantities: Record<number, number>
  catalogLoadedAt: number
  quantitiesLoadedAt: number
  loadedAt: number
}

const CATALOG_CACHE_VERSION = 'catalog-2026-05-01-v2'
const CATALOG_TTL_MS = 5 * 60 * 1000
const QUANTITIES_TTL_MS = 45 * 1000
const cache = new Map<number, AlbumCacheEntry>()
const listeners = new Set<() => void>()
let version = 0

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return version
}

function emitChange() {
  version += 1
  listeners.forEach((listener) => listener())
}

function storageKey(albumId: number) {
  return `album-cache:${CATALOG_CACHE_VERSION}:${albumId}`
}

function cleanupLegacyAlbumCaches() {
  if (typeof window === 'undefined') return
  try {
    const currentPrefix = `album-cache:${CATALOG_CACHE_VERSION}:`
    for (let i = window.sessionStorage.length - 1; i >= 0; i -= 1) {
      const key = window.sessionStorage.key(i)
      if (key?.startsWith('album-cache:') && !key.startsWith(currentPrefix)) {
        window.sessionStorage.removeItem(key)
      }
    }
  } catch {
    // Cache cleanup is best-effort.
  }
}

function readPersisted(albumId: number): PersistedAlbumCache | null {
  if (typeof window === 'undefined') return null
  try {
    cleanupLegacyAlbumCaches()
    const raw = window.sessionStorage.getItem(storageKey(albumId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as PersistedAlbumCache
    if (parsed.cacheVersion !== CATALOG_CACHE_VERSION) return null
    if (!Array.isArray(parsed.catalog) || typeof parsed.quantities !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

function persist(entry: AlbumCacheEntry) {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedAlbumCache = {
      cacheVersion: CATALOG_CACHE_VERSION,
      album: entry.album,
      catalog: entry.catalog,
      quantities: entry.quantities,
      catalogLoadedAt: entry.catalogLoadedAt,
      quantitiesLoadedAt: entry.quantitiesLoadedAt,
      loadedAt: entry.loadedAt,
    }
    window.sessionStorage.setItem(storageKey(entry.albumId), JSON.stringify(payload))
  } catch {
    // Storage is best-effort; the memory cache is still authoritative.
  }
}

function createEntry(albumId: number): AlbumCacheEntry {
  const persisted = readPersisted(albumId)
  return {
    albumId,
    album: persisted?.album,
    catalog: persisted?.catalog ?? [],
    quantities: persisted?.quantities ?? {},
    loading: false,
    refreshing: false,
    catalogLoadedAt: persisted?.catalogLoadedAt ?? 0,
    quantitiesLoadedAt: persisted?.quantitiesLoadedAt ?? 0,
    loadedAt: persisted?.loadedAt ?? 0,
    pending: {},
  }
}

function getEntry(albumId: number) {
  let entry = cache.get(albumId)
  if (!entry) {
    entry = createEntry(albumId)
    cache.set(albumId, entry)
  }
  return entry
}

function setError(entry: AlbumCacheEntry, error: unknown) {
  entry.error = error instanceof Error ? error.message : 'Erro ao sincronizar álbum'
}

function mergeQuantities(items: Array<{ stickerId: number; quantity: number }>) {
  const next: Record<number, number> = {}
  for (const item of items) {
    next[item.stickerId] = item.quantity
  }
  return next
}

async function loadCatalog(albumId: number, force = false) {
  const entry = getEntry(albumId)
  const isFresh = Date.now() - entry.catalogLoadedAt < CATALOG_TTL_MS
  if (!force && entry.catalog.length > 0 && isFresh) return
  if (entry.catalogRequest) return entry.catalogRequest

  entry.loading = entry.catalog.length === 0 || Object.keys(entry.quantities).length === 0
  entry.refreshing = !entry.loading
  entry.error = undefined
  emitChange()

  entry.catalogRequest = stickerApi.catalog(albumId)
    .then((res) => {
      entry.album = res.album
      entry.catalog = [...(res.stickers || [])].sort((a, b) => a.sortOrder - b.sortOrder)
      entry.catalogLoadedAt = Date.now()
      entry.loadedAt = Date.now()
      persist(entry)
    })
    .catch((error) => {
      setError(entry, error)
      throw error
    })
    .finally(() => {
      entry.catalogRequest = undefined
      entry.loading = false
      entry.refreshing = false
      emitChange()
    })

  return entry.catalogRequest
}

export async function refreshAlbumQuantities(albumId: number, force = false) {
  const entry = getEntry(albumId)
  const isFresh = Date.now() - entry.quantitiesLoadedAt < QUANTITIES_TTL_MS
  if (!force && Object.keys(entry.quantities).length > 0 && isFresh) return
  if (entry.quantitiesRequest) return entry.quantitiesRequest

  entry.loading = entry.catalog.length === 0 && Object.keys(entry.quantities).length === 0
  entry.refreshing = !entry.loading
  entry.error = undefined
  emitChange()

  entry.quantitiesRequest = stickerApi.quantities(albumId)
    .then((res) => {
      entry.album = { ...entry.album, ...res.album }
      entry.quantities = mergeQuantities(res.quantities || [])
      entry.quantitiesLoadedAt = Date.now()
      entry.loadedAt = Date.now()
      persist(entry)
    })
    .catch((error) => {
      setError(entry, error)
      throw error
    })
    .finally(() => {
      entry.quantitiesRequest = undefined
      entry.loading = false
      entry.refreshing = false
      emitChange()
    })

  return entry.quantitiesRequest
}

export async function ensureAlbumLoaded(albumId: number) {
  if (!albumId || Number.isNaN(albumId)) return
  await Promise.allSettled([
    loadCatalog(albumId),
    refreshAlbumQuantities(albumId),
  ])
}

function getDisplayQuantity(entry: AlbumCacheEntry, stickerId: number) {
  return Math.max(0, (entry.quantities[stickerId] ?? 0) + (entry.pending[stickerId] ?? 0))
}

export function getAlbumStickers(albumId: number): AlbumSticker[] {
  const entry = getEntry(albumId)
  return entry.catalog.map((sticker) => {
    const quantity = getDisplayQuantity(entry, sticker.id)
    return {
      ...sticker,
      quantity,
      isMissing: quantity === 0,
    }
  })
}

function getStats(stickers: AlbumSticker[]): AlbumStats {
  const mainStickers = stickers.filter((sticker) => sticker.collectionScope === 'MAIN_ALBUM')
  const totalMain = mainStickers.length
  const obtained = mainStickers.filter((sticker) => sticker.quantity > 0).length
  const missing = totalMain - obtained
  const duplicates = mainStickers.reduce((sum, sticker) => sum + Math.max(0, sticker.quantity - 1), 0)
  const percent = totalMain > 0 ? Math.round((obtained / totalMain) * 100) : 0
  return { totalMain, obtained, missing, duplicates, percent }
}

function getSections(stickers: AlbumSticker[]): SectionProgress[] {
  const sections = new Map<string, { total: number; obtained: number }>()
  for (const sticker of stickers.filter((item) => item.collectionScope === 'MAIN_ALBUM')) {
    const current = sections.get(sticker.section) ?? { total: 0, obtained: 0 }
    current.total += 1
    if (sticker.quantity > 0) current.obtained += 1
    sections.set(sticker.section, current)
  }
  return Array.from(sections.entries())
    .map(([section, values]) => ({
      section,
      total: values.total,
      obtained: values.obtained,
      percent: values.total > 0 ? Math.round((values.obtained / values.total) * 100) : 0,
    }))
    .sort((a, b) => b.obtained - a.obtained || b.percent - a.percent || a.section.localeCompare(b.section))
}

function addPendingDelta(albumId: number, stickerId: number, delta: number) {
  const entry = getEntry(albumId)
  const nextDelta = (entry.pending[stickerId] ?? 0) + delta
  if (nextDelta === 0) {
    delete entry.pending[stickerId]
  } else {
    entry.pending[stickerId] = nextDelta
  }
  emitChange()
}

async function mutateSticker(albumId: number, stickerId: number, delta: 1 | -1) {
  const entry = getEntry(albumId)
  if (delta < 0 && getDisplayQuantity(entry, stickerId) <= 0) {
    return { success: true, quantity: 0, before: 0 }
  }

  addPendingDelta(albumId, stickerId, delta)
  try {
    const res = delta > 0
      ? await stickerApi.increment(albumId, stickerId)
      : await stickerApi.decrement(albumId, stickerId)
    addPendingDelta(albumId, stickerId, -delta as 1 | -1)
    entry.quantities[stickerId] = res.quantity
    entry.quantitiesLoadedAt = Date.now()
    entry.loadedAt = Date.now()
    persist(entry)
    emitChange()
    return res
  } catch (error) {
    addPendingDelta(albumId, stickerId, -delta as 1 | -1)
    throw error
  }
}

export function incrementSticker(albumId: number, stickerId: number) {
  return mutateSticker(albumId, stickerId, 1)
}

export function decrementSticker(albumId: number, stickerId: number) {
  return mutateSticker(albumId, stickerId, -1)
}

export async function batchAddByCode(albumId: number, code: string) {
  const normalized = code.trim().toUpperCase().replace(/^CC-LAM(\d+)$/, 'CC$1')
  const entry = getEntry(albumId)
  await loadCatalog(albumId)
  const sticker = entry.catalog.find((item) => item.code.toUpperCase() === normalized)

  if (sticker) {
    return incrementSticker(albumId, sticker.id)
  }

  return { updated: [], invalid: [normalized] }
}

export function invalidateAlbum(albumId: number) {
  cache.delete(albumId)
  if (typeof window !== 'undefined') {
    window.sessionStorage.removeItem(storageKey(albumId))
  }
  emitChange()
}

export function filterAlbumStickers(stickers: AlbumSticker[], search: string) {
  const term = search.trim().toLowerCase()
  if (!term) return stickers
  return stickers.filter((sticker) => {
    return (
      sticker.code.toLowerCase().includes(term) ||
      sticker.title.toLowerCase().includes(term) ||
      sticker.section.toLowerCase().includes(term) ||
      sticker.team?.toLowerCase().includes(term) ||
      sticker.groupName?.toLowerCase().includes(term)
    )
  })
}

export function useAlbumStickers(albumId: number) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    if (!albumId || Number.isNaN(albumId)) return
    void ensureAlbumLoaded(albumId)

    const handleFocus = () => {
      void refreshAlbumQuantities(albumId, true)
    }

    window.addEventListener('focus', handleFocus)
    return () => window.removeEventListener('focus', handleFocus)
  }, [albumId])

  return useMemo(() => {
    const entry = getEntry(albumId)
    const stickers = getAlbumStickers(albumId)
    const pendingIds = new Set(Object.keys(entry.pending).map(Number))

    return {
      album: entry.album,
      stickers,
      stats: getStats(stickers),
      sections: getSections(stickers),
      loading: entry.loading && stickers.length === 0,
      refreshing: entry.refreshing,
      loaded: entry.catalog.length > 0 && Object.keys(entry.quantities).length > 0,
      error: entry.error,
      pendingIds,
      increment: (stickerId: number) => incrementSticker(albumId, stickerId),
      decrement: (stickerId: number) => decrementSticker(albumId, stickerId),
      batchAddByCode: (code: string) => batchAddByCode(albumId, code),
      refresh: () => refreshAlbumQuantities(albumId, true),
    }
  }, [albumId, snapshot])
}
