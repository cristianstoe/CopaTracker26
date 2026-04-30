/**
 * Mapeia prefixos de códigos de figurinhas para ISO 3166-1 alpha-2
 * correspondente ao país da bandeira no projeto HatScripts circle-flags.
 *
 * As bandeiras circulares em SVG estão em /public/flags/{code}.svg
 * e são servidas como arquivos estáticos em /flags/{code}.svg.
 */

const prefixToIso: Record<string, string> = {
  // Códigos especiais sem bandeira de país (retornam troféu/fallback)
  FWC: '',

  // Países com prefixo de 3 letras
  ALG: 'dz',
  ARG: 'ar',
  AUS: 'au',
  AUT: 'at',
  BEL: 'be',
  BIH: 'ba',
  BRA: 'br',
  CAN: 'ca',
  CIV: 'ci',
  COD: 'cd',
  COL: 'co',
  CPV: 'cv',
  CRO: 'hr',
  CZE: 'cz',
  ECU: 'ec',
  EGY: 'eg',
  ENG: 'gb-eng',
  ESP: 'es',
  FRA: 'fr',
  GER: 'de',
  GHA: 'gh',
  HAI: 'ht',
  IRN: 'ir',
  IRQ: 'iq',
  JOR: 'jo',
  JPN: 'jp',
  KOR: 'kr',
  KSA: 'sa',
  MAR: 'ma',
  MEX: 'mx',
  NED: 'nl',
  NOR: 'no',
  NZL: 'nz',
  PAN: 'pa',
  PAR: 'py',
  POR: 'pt',
  QAT: 'qa',
  RSA: 'za',
  SCO: 'gb-sct',
  SEN: 'sn',
  SUI: 'ch',
  SWE: 'se',
  SWI: 'ch',
  TUN: 'tn',
  TUR: 'tr',
  URU: 'uy',
  USA: 'us',
  UZB: 'uz',

  // Códigos especiais de 2 letras que mapeiam para países
  AD: 'ca',
  AH: 'ma',
  CP: 'us',
  CR: 'pt',
  EH: 'no',
  FV: 'uy',
  FW: 'de',
  HS: 'kr',
  JB: 'gb-eng',
  JD: 'be',
  KM: 'fr',
  LD: 'co',
  LM: 'ar',
  LMO: 'hr',
  LY: 'es',
  MC: 'ec',
  MS: 'eg',
  RJ: 'mx',
  RL: 'pl',
  VJ: 'br',
}

const sectionNameToIso: Record<string, string> = {
  Algeria: 'dz',
  Argentina: 'ar',
  Australia: 'au',
  Austria: 'at',
  Belgium: 'be',
  'Bosnia and Herzegovina': 'ba',
  Brazil: 'br',
  Canada: 'ca',
  'Cape Verde': 'cv',
  Colombia: 'co',
  'Congo DR': 'cd',
  Croatia: 'hr',
  'Curaçao': 'cw',
  Czechia: 'cz',
  Ecuador: 'ec',
  Egypt: 'eg',
  England: 'gb-eng',
  France: 'fr',
  Germany: 'de',
  Ghana: 'gh',
  Haiti: 'ht',
  Iran: 'ir',
  Iraq: 'iq',
  'Ivory Coast': 'ci',
  Japan: 'jp',
  Jordan: 'jo',
  Mexico: 'mx',
  Morocco: 'ma',
  Netherlands: 'nl',
  'New Zealand': 'nz',
  Norway: 'no',
  Panama: 'pa',
  Paraguay: 'py',
  Poland: 'pl',
  Portugal: 'pt',
  Qatar: 'qa',
  'Saudi Arabia': 'sa',
  Scotland: 'gb-sct',
  Senegal: 'sn',
  'South Africa': 'za',
  'South Korea': 'kr',
  Spain: 'es',
  Sweden: 'se',
  Switzerland: 'ch',
  Tunisia: 'tn',
  Türkiye: 'tr',
  USA: 'us',
  Uruguay: 'uy',
  Uzbekistan: 'uz',
}

const countryNames: Record<string, string> = {
  dz: 'Argélia',
  ar: 'Argentina',
  au: 'Austrália',
  at: 'Áustria',
  ba: 'Bósnia e Herzegovina',
  be: 'Bélgica',
  br: 'Brasil',
  ca: 'Canadá',
  ci: 'Costa do Marfim',
  cd: 'Congo DR',
  co: 'Colômbia',
  cv: 'Cabo Verde',
  hr: 'Croácia',
  cz: 'Rep. Tcheca',
  ec: 'Equador',
  eg: 'Egito',
  'gb-eng': 'Inglaterra',
  es: 'Espanha',
  fr: 'França',
  de: 'Alemanha',
  gh: 'Gana',
  ht: 'Haiti',
  ir: 'Irã',
  iq: 'Iraque',
  jo: 'Jordânia',
  jp: 'Japão',
  kr: 'Coreia do Sul',
  sa: 'Arábia Saudita',
  ma: 'Marrocos',
  mx: 'México',
  nl: 'Holanda',
  no: 'Noruega',
  nz: 'Nova Zelândia',
  pa: 'Panamá',
  py: 'Paraguai',
  pt: 'Portugal',
  qa: 'Catar',
  za: 'África do Sul',
  'gb-sct': 'Escócia',
  sn: 'Senegal',
  ch: 'Suíça',
  se: 'Suécia',
  tn: 'Tunísia',
  tr: 'Turquia',
  uy: 'Uruguai',
  us: 'Estados Unidos',
  uz: 'Uzbequistão',
  'gb-wls': 'País de Gales',
  pl: 'Polônia',
}

/**
 * Retorna o caminho da bandeira circular SVG ou null se não houver mapeamento.
 * Aceita código de figurinha (ex: "BRA1") ou nome de seção (ex: "Brazil").
 * Caminho relativo à raiz do site: /flags/{iso}.svg
 */
export function getFlagSrc(code: string): string | null {
  if (!code) return null

  const upper = code.toUpperCase()

  // 1. Tentar como prefixo de código de figurinha (3 letras)
  const prefix3 = upper.slice(0, 3)
  const iso3 = prefixToIso[prefix3]
  if (iso3 !== undefined) {
    if (iso3 === '') return null
    return `/flags/${iso3}.svg`
  }

  // 2. Tentar como prefixo de código de figurinha (2 letras)
  const prefix2 = upper.slice(0, 2)
  const iso2 = prefixToIso[prefix2]
  if (iso2 !== undefined) {
    if (iso2 === '') return null
    return `/flags/${iso2}.svg`
  }

  // 3. Tentar como nome de seção direto (para sections.tsx)
  const isoFromName = sectionNameToIso[code]
  if (isoFromName) {
    return `/flags/${isoFromName}.svg`
  }

  return null
}

/**
 * Retorna o nome do país em português com base no código da figurinha.
 */
export function getCountryName(code: string): string {
  const src = getFlagSrc(code)
  if (!src) return ''
  const iso = src.replace('/flags/', '').replace('.svg', '')
  return countryNames[iso] || ''
}
