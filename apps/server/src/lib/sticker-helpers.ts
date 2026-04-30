/**
 * Helpers centralizados para cálculo de status de figurinhas.
 * Regra de ouro: status é sempre derivado da quantity total.
 * - Uma figurinha conta como "colada" apenas uma vez.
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
