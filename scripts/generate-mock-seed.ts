import * as fs from 'fs'

// Gera seed mock com exatamente 980 figurinhas para testar seed-db.ts
const TEAMS = ['BRA', 'ARG', 'GER', 'FRA', 'ESP', 'MEX', 'USA', 'ENG', 'ITA', 'NED', 'POR', 'URU', 'COL', 'JPN', 'KOR']
const STICKERS_PER_TEAM = 19 // 19 * 15 = 285
const SPECIALS = 15 // FWC1-FWC15
const CC_LAM = 10 // Coca Cola Latin America
const FOIL = 10 // Foil
const EXTRA_ALLOWED = 5 // Extra/Base permitidos
// 285 + 15 + 10 + 10 + 5 = 325... preciso de mais

// Vou fazer uma distribuição maior
const ALL_TEAMS = [
  'BRA', 'ARG', 'GER', 'FRA', 'ESP', 'MEX', 'USA', 'ENG', 'ITA', 'NED',
  'POR', 'URU', 'COL', 'JPN', 'KOR', 'AUS', 'CAN', 'CHI', 'ECU', 'PER',
  'PAR', 'BOL', 'VEN', 'CRC', 'HON', 'GUA', 'PAN', 'JAM', 'HAI', 'TRI',
  'MAR', 'EGY', 'SEN', 'TUN', 'NGA', 'GHA', 'CMR', 'CIV', 'ALG', 'RSA',
  'IRN', 'KSA', 'QAT', 'UAE', 'IRQ', 'UZB', 'CHN', 'THA', 'VIE', 'IND',
]

const stickers: any[] = []
let sortOrder = 0

// FWC Specials (1-20)
for (let i = 1; i <= 20; i++) {
  sortOrder++
  stickers.push({
    code: `FWC${i}`,
    title: `Special ${i}`,
    section: 'album principal',
    groupName: 'Specials',
    type: 'special',
    team: null,
    sortOrder,
    sourceSection: 'Álbum Principal',
    isPromo: false,
    isFoil: false,
    isBaseAlbum: true,
    isEnabled: true,
  })
}

// Teams: 19 stickers each * 50 teams = 950... muito. Vamos fazer 19 * 48 = 912 + 20 specials = 932
// Precisa de +48. Vou adicionar Coca-Cola e Foil.

const PLAYER_NAMES = [
  'Player A', 'Player B', 'Player C', 'Player D', 'Player E',
  'Player F', 'Player G', 'Player H', 'Player I', 'Player J',
  'Player K', 'Player L', 'Player M', 'Player N', 'Player O',
  'Player P', 'Player Q',
]

for (const team of ALL_TEAMS.slice(0, 48)) {
  // Team photo
  sortOrder++
  stickers.push({
    code: `${team}1`,
    title: 'Team Photo',
    section: 'album principal',
    groupName: team,
    type: 'team',
    team,
    sortOrder,
    sourceSection: 'Álbum Principal',
    isPromo: false,
    isFoil: false,
    isBaseAlbum: true,
    isEnabled: true,
  })

  // Team logo
  sortOrder++
  stickers.push({
    code: `${team}2`,
    title: 'Team Logo',
    section: 'album principal',
    groupName: team,
    type: 'logo',
    team,
    sortOrder,
    sourceSection: 'Álbum Principal',
    isPromo: false,
    isFoil: false,
    isBaseAlbum: true,
    isEnabled: true,
  })

  // Players
  for (let i = 0; i < PLAYER_NAMES.length; i++) {
    sortOrder++
    stickers.push({
      code: `${team}${i + 3}`,
      title: `${PLAYER_NAMES[i]}`,
      section: 'album principal',
      groupName: team,
      type: 'player',
      team,
      sortOrder,
      sourceSection: 'Álbum Principal',
      isPromo: false,
      isFoil: false,
      isBaseAlbum: true,
      isEnabled: true,
    })
  }
}

// Coca Cola Latin America (20)
for (let i = 1; i <= 20; i++) {
  sortOrder++
  stickers.push({
    code: `CC-LAM${i}`,
    title: `Coca Cola Latin America ${i}`,
    section: 'coca cola / latin america',
    groupName: 'Coca Cola',
    type: 'special',
    team: null,
    sortOrder,
    sourceSection: 'Coca Cola / Latin America',
    isPromo: true,
    isFoil: false,
    isBaseAlbum: false,
    isEnabled: true,
  })
}

// Foil (8)
for (let i = 1; i <= 8; i++) {
  sortOrder++
  stickers.push({
    code: `FOIL${i}`,
    title: `Foil ${i}`,
    section: 'album principal',
    groupName: 'Foil',
    type: 'special',
    team: null,
    sortOrder,
    sourceSection: 'Foil',
    isPromo: false,
    isFoil: true,
    isBaseAlbum: true,
    isEnabled: true,
  })
}

// Extra allowed (20) to reach 980
for (let i = 1; i <= 20; i++) {
  sortOrder++
  stickers.push({
    code: `EXTRA${i}`,
    title: `Extra ${i}`,
    section: 'album principal',
    groupName: 'Extra',
    type: 'special',
    team: null,
    sortOrder,
    sourceSection: 'Extra / Base',
    isPromo: false,
    isFoil: false,
    isBaseAlbum: true,
    isEnabled: true,
  })
}

console.log(`Total gerado: ${stickers.length}`)

if (stickers.length !== 980) {
  console.error(`Divergência: gerado ${stickers.length}, esperado 980`)
  process.exit(1)
}

const seed = {
  meta: {
    source: 'LastSticker',
    sourceUrl: 'https://www.laststicker.com/cards/panini_world_cup_2026/',
    version: 'v1-mock',
    importedAt: new Date().toISOString(),
    totalStickers: stickers.length,
  },
  collection: {
    name: 'Copa do Mundo 2026',
    year: 2026,
    sourceName: 'LastSticker',
    sourceUrl: 'https://www.laststicker.com/cards/panini_world_cup_2026/',
    version: 'v1-mock',
  },
  stickers,
}

if (!fs.existsSync('seeds')) fs.mkdirSync('seeds')
fs.writeFileSync('seeds/copa2026-v1.json', JSON.stringify(seed, null, 2))
console.log('Seed mock gerada: seeds/copa2026-v1.json')
