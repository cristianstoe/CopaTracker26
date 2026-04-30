import { describe, it, expect } from 'vitest'
import {
  isMissing,
  isOwned,
  hasDuplicates,
  getOwnedCount,
  getDuplicateCount,
  getMissingCount,
  calculateStats,
} from './sticker-helpers'

describe('sticker-helpers', () => {
  describe('status por quantity individual', () => {
    it('quantity = 0 → faltando, não colada, 0 repetidas', () => {
      expect(isMissing(0)).toBe(true)
      expect(isOwned(0)).toBe(false)
      expect(hasDuplicates(0)).toBe(false)
      expect(getOwnedCount(0)).toBe(0)
      expect(getDuplicateCount(0)).toBe(0)
      expect(getMissingCount(0)).toBe(1)
    })

    it('quantity = 1 → colada, 0 repetidas', () => {
      expect(isMissing(1)).toBe(false)
      expect(isOwned(1)).toBe(true)
      expect(hasDuplicates(1)).toBe(false)
      expect(getOwnedCount(1)).toBe(1)
      expect(getDuplicateCount(1)).toBe(0)
      expect(getMissingCount(1)).toBe(0)
    })

    it('quantity = 2 → colada, 1 repetida', () => {
      expect(isMissing(2)).toBe(false)
      expect(isOwned(2)).toBe(true)
      expect(hasDuplicates(2)).toBe(true)
      expect(getOwnedCount(2)).toBe(1)
      expect(getDuplicateCount(2)).toBe(1)
      expect(getMissingCount(2)).toBe(0)
    })

    it('quantity = 3 → colada, 2 repetidas', () => {
      expect(isMissing(3)).toBe(false)
      expect(isOwned(3)).toBe(true)
      expect(hasDuplicates(3)).toBe(true)
      expect(getOwnedCount(3)).toBe(1)
      expect(getDuplicateCount(3)).toBe(2)
      expect(getMissingCount(3)).toBe(0)
    })
  })

  describe('estatísticas agregadas', () => {
    it('todas faltando → 0 coladas, 980 faltantes, 0 repetidas', () => {
      const quantities = Array(980).fill(0)
      const stats = calculateStats(quantities, 980)
      expect(stats.owned).toBe(0)
      expect(stats.missing).toBe(980)
      expect(stats.duplicates).toBe(0)
      expect(stats.percent).toBe(0)
    })

    it('todas coladas 1x → 980 coladas, 0 faltantes, 0 repetidas', () => {
      const quantities = Array(980).fill(1)
      const stats = calculateStats(quantities, 980)
      expect(stats.owned).toBe(980)
      expect(stats.missing).toBe(0)
      expect(stats.duplicates).toBe(0)
      expect(stats.percent).toBe(100)
    })

    it('metade colada 1x, metade faltando → 490 coladas, 490 faltantes', () => {
      const quantities = [...Array(490).fill(1), ...Array(490).fill(0)]
      const stats = calculateStats(quantities, 980)
      expect(stats.owned).toBe(490)
      expect(stats.missing).toBe(490)
      expect(stats.duplicates).toBe(0)
      expect(stats.percent).toBe(50)
    })

    it('algumas com repetidas não aumentam coladas além de 1 por figurinha', () => {
      const quantities = [0, 1, 2, 3, 0, 1, 4]
      const stats = calculateStats(quantities, 7)
      expect(stats.owned).toBe(5) // 5 figurinhas com qty > 0
      expect(stats.missing).toBe(2) // 2 figurinhas com qty === 0
      expect(stats.duplicates).toBe(6) // (0) + (0) + (1) + (2) + (0) + (0) + (3) = 6
      expect(stats.percent).toBe(71) // 5/7 ≈ 71%
    })

    it('quantity alta → repetidas corretas', () => {
      expect(getDuplicateCount(10)).toBe(9)
      expect(getOwnedCount(10)).toBe(1)
      expect(getMissingCount(10)).toBe(0)
    })
  })
})
