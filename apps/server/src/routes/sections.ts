import type { FastifyInstance } from 'fastify'
import { db } from '../db/index.js'
import { albums, albumStickers, stickers, albumMembers } from '../db/schema.js'
import { eq, and } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'

export async function sectionRoutes(app: FastifyInstance) {
  app.get('/:id/sections', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const [album] = await db
      .select({
        id: albums.id,
        name: albums.name,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, request.user!.id)))
      .limit(1)
    if (!album) return reply.status(403).send({ error: 'acesso_negado' })

    // Buscar todas as figurinhas do álbum com dados necessários
    const rows = await db
      .select({
        section: stickers.section,
        type: stickers.type,
        code: stickers.code,
        quantity: albumStickers.quantity,
        isFoil: stickers.isFoil,
        isPromo: stickers.isPromo,
      })
      .from(albumStickers)
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .where(and(
        eq(albumStickers.albumId, albumId),
        eq(stickers.collectionScope, 'MAIN_ALBUM')
      ))
      .orderBy(stickers.section, stickers.sortOrder)

    // Agrupar por seção
    const sectionMap = new Map<string, {
      section: string
      total: number
      obtained: number
      missing: number
      percent: number
      missingCodes: string[]
      types: Record<string, { total: number; obtained: number }>
      hasFoil: boolean
      hasPromo: boolean
    }>()

    for (const row of rows) {
      if (!sectionMap.has(row.section)) {
        sectionMap.set(row.section, {
          section: row.section,
          total: 0,
          obtained: 0,
          missing: 0,
          percent: 0,
          missingCodes: [],
          types: {},
          hasFoil: false,
          hasPromo: false,
        })
      }

      const sec = sectionMap.get(row.section)!
      sec.total++

      if (row.quantity >= 1) {
        sec.obtained++
      } else {
        sec.missing++
        sec.missingCodes.push(row.code)
      }

      if (!sec.types[row.type]) {
        sec.types[row.type] = { total: 0, obtained: 0 }
      }
      sec.types[row.type].total++
      if (row.quantity >= 1) {
        sec.types[row.type].obtained++
      }

      if (row.isFoil) sec.hasFoil = true
      if (row.isPromo) sec.hasPromo = true
    }

    const sections = Array.from(sectionMap.values()).map((sec) => ({
      section: sec.section,
      total: sec.total,
      obtained: sec.obtained,
      missing: sec.missing,
      percent: sec.total > 0 ? Math.round((sec.obtained / sec.total) * 100) : 0,
      missingCodes: sec.missingCodes,
      types: sec.types,
      hasFoil: sec.hasFoil,
      hasPromo: sec.hasPromo,
    }))

    // Ordenar: seleções primeiro, depois especiais; dentro de cada grupo, por percentual
    const teamSections = sections
      .filter((s) => s.total >= 10) // seleções têm ~20 figurinhas, especiais têm poucas
      .sort((a, b) => b.percent - a.percent || a.section.localeCompare(b.section))

    const specialSections = sections
      .filter((s) => s.total < 10)
      .sort((a, b) => b.percent - a.percent || a.section.localeCompare(b.section))

    return {
      album: { id: album.id, name: album.name },
      stats: {
        totalSections: sections.length,
        completedSections: sections.filter((s) => s.percent === 100).length,
      },
      teams: teamSections,
      specials: specialSections,
    }
  })
}
