import { describe, it, expect } from 'vitest'
import { getTopCollectedSections, SectionSummary } from './section-helpers'

describe('getTopCollectedSections', () => {
  it('ordena por obtained decrescente', () => {
    const sections: SectionSummary[] = [
      { section: 'Argentina', total: 20, obtained: 5, percent: 25 },
      { section: 'Brazil', total: 20, obtained: 10, percent: 50 },
      { section: 'France', total: 20, obtained: 3, percent: 15 },
    ]
    const result = getTopCollectedSections(sections, 4)
    expect(result.map((s) => s.section)).toEqual(['Brazil', 'Argentina', 'France'])
  })

  it('desempata por percentual quando obtained é igual', () => {
    const sections: SectionSummary[] = [
      { section: 'A', total: 10, obtained: 5, percent: 50 },
      { section: 'B', total: 20, obtained: 5, percent: 25 },
      { section: 'C', total: 5, obtained: 5, percent: 100 },
    ]
    const result = getTopCollectedSections(sections, 4)
    expect(result.map((s) => s.section)).toEqual(['C', 'A', 'B'])
  })

  it('desempata por nome alfabético quando obtained e percentual são iguais', () => {
    const sections: SectionSummary[] = [
      { section: 'Zebra', total: 10, obtained: 5, percent: 50 },
      { section: 'Alpha', total: 10, obtained: 5, percent: 50 },
      { section: 'Beta', total: 10, obtained: 5, percent: 50 },
    ]
    const result = getTopCollectedSections(sections, 4)
    expect(result.map((s) => s.section)).toEqual(['Alpha', 'Beta', 'Zebra'])
  })

  it('respeita o limite de 4 por padrão', () => {
    const sections: SectionSummary[] = Array.from({ length: 10 }, (_, i) => ({
      section: `Sec ${i}`,
      total: 20,
      obtained: i,
      percent: i * 5,
    })).reverse()

    const result = getTopCollectedSections(sections)
    expect(result).toHaveLength(4)
    expect(result[0].section).toBe('Sec 9')
    expect(result[3].section).toBe('Sec 6')
  })

  it('retorna as 4 primeiras por ordem do álbum quando nenhuma está colada', () => {
    const sections: SectionSummary[] = [
      { section: 'Gamma', total: 20, obtained: 0, percent: 0 },
      { section: 'Alpha', total: 20, obtained: 0, percent: 0 },
      { section: 'Beta', total: 20, obtained: 0, percent: 0 },
      { section: 'Delta', total: 20, obtained: 0, percent: 0 },
      { section: 'Epsilon', total: 20, obtained: 0, percent: 0 },
    ]
    const result = getTopCollectedSections(sections, 4)
    expect(result).toHaveLength(4)
    // Quando obtained=0 e percent=0, ordena alfabeticamente
    expect(result.map((s) => s.section)).toEqual(['Alpha', 'Beta', 'Delta', 'Epsilon'])
  })

  it('ignora seções com total = 0', () => {
    const sections: SectionSummary[] = [
      { section: 'Valid', total: 10, obtained: 3, percent: 30 },
      { section: 'Empty', total: 0, obtained: 0, percent: 0 },
    ]
    const result = getTopCollectedSections(sections, 4)
    expect(result).toHaveLength(1)
    expect(result[0].section).toBe('Valid')
  })
})
