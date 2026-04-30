/**
 * Retorna as seções com mais figurinhas coladas.
 *
 * Regra de ordenação:
 * 1. Obtained (coladas) decrescente
 * 2. Percentual decrescente (desempate)
 * 3. Nome da seção alfabético (desempate final, estável)
 */
export interface SectionSummary {
  section: string
  total: number
  obtained: number
  percent: number
}

export function getTopCollectedSections(
  sections: SectionSummary[],
  limit = 4
): SectionSummary[] {
  return sections
    .filter((s) => s.total > 0)
    .sort((a, b) => {
      // 1. Mais coladas primeiro
      if (b.obtained !== a.obtained) {
        return b.obtained - a.obtained
      }
      // 2. Desempate: maior percentual
      if (b.percent !== a.percent) {
        return b.percent - a.percent
      }
      // 3. Desempate final: nome alfabético estável
      return a.section.localeCompare(b.section)
    })
    .slice(0, limit)
}
