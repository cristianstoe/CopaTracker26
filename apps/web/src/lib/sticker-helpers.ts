/**
 * Helpers centralizados para cálculo de status de figurinhas.
 * Regra de ouro: status é sempre derivado da quantity total.
 * - Uma figurinha conta como "colada" apenas uma vez (independente da quantity).
 * - Repetidas = excedente da primeira cópia = max(quantity - 1, 0).
 */

export function isMissing(quantity: number): boolean {
  return quantity === 0
}

export function isOwned(quantity: number): boolean {
  return quantity > 0
}

export function hasDuplicates(quantity: number): boolean {
  return quantity > 1
}

export function getOwnedCount(quantity: number): number {
  return quantity > 0 ? 1 : 0
}

export function getDuplicateCount(quantity: number): number {
  return Math.max(quantity - 1, 0)
}

export function getMissingCount(quantity: number): number {
  return quantity === 0 ? 1 : 0
}

/**
 * Calcula estatísticas agregadas de uma lista de figurinhas.
 */
export interface StickerStats {
  owned: number
  missing: number
  duplicates: number
  totalStickers: number
  percent: number
}

export function calculateStats(
  quantities: number[],
  totalMain: number = 980
): StickerStats {
  const owned = quantities.filter((q) => q > 0).length
  const missing = quantities.filter((q) => q === 0).length
  const duplicates = quantities.reduce((sum, q) => sum + Math.max(q - 1, 0), 0)
  const percent = totalMain > 0 ? Math.round((owned / totalMain) * 100) : 0

  return {
    owned,
    missing,
    duplicates,
    totalStickers: quantities.length,
    percent,
  }
}
