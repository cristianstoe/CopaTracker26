import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/index.js'
import { stickers, albumStickers, collections } from '../db/schema.js'
import { eq, and, like, or, sql, gte, inArray } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { getAlbumMembership } from '../lib/albums.js'
import { initializeAlbumStickers, recordAlbumEvent, updateStickerQuantity } from '../lib/stickers.js'

const querySchema = z.object({
  search: z.string().optional(),
  section: z.string().optional(),
  team: z.string().optional(),
  type: z.string().optional(),
  status: z.enum(['all', 'missing', 'owned', 'duplicate']).optional().default('all'),
})

export async function stickerRoutes(app: FastifyInstance) {
  // Listar stickers do álbum com quantity atual
  app.get('/:id/stickers', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const membership = await getAlbumMembership(albumId, user.id)
    if (!membership) {
      return reply.status(403).send({ error: 'acesso_negado' })
    }

    // Garantir que album_stickers existam (se álbum antigo sem inicialização)
    const existingCount = db.select({ count: sql<number>`count(*)` }).from(albumStickers).where(eq(albumStickers.albumId, albumId)).get()
    if (!existingCount || existingCount.count === 0) {
      await initializeAlbumStickers(albumId)
    }

    const query = querySchema.parse(request.query)

    // Construir filtros
    const conditions: any[] = [eq(albumStickers.albumId, albumId)]

    if (query.status === 'missing') {
      conditions.push(eq(albumStickers.quantity, 0))
    } else if (query.status === 'owned') {
      conditions.push(gte(albumStickers.quantity, 1))
    } else if (query.status === 'duplicate') {
      conditions.push(gte(albumStickers.quantity, 2))
    }

    if (query.section) {
      conditions.push(like(stickers.section, `%${query.section}%`))
    }

    if (query.team) {
      conditions.push(like(stickers.team, `%${query.team}%`))
    }

    if (query.type) {
      conditions.push(eq(stickers.type, query.type))
    }

    // Busca por código (prefixo) ou título (substring, case-insensitive)
    let searchCondition: any = undefined
    if (query.search) {
      const searchUpper = query.search.toUpperCase().trim()
      const searchLower = query.search.toLowerCase().trim()
      searchCondition = or(
        like(stickers.code, `${searchUpper}%`),
        sql`lower(${stickers.title}) LIKE ${`%${searchLower}%`}`
      )
    }

    const whereClause = searchCondition
      ? and(...conditions, searchCondition)
      : and(...conditions)

    const results = db
      .select({
        sticker: stickers,
        albumSticker: albumStickers,
      })
      .from(albumStickers)
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .where(whereClause)
      .orderBy(stickers.sortOrder)
      .all()

    return {
      stickers: results.map(r => ({
        id: r.sticker.id,
        code: r.sticker.code,
        title: r.sticker.title,
        section: r.sticker.section,
        groupName: r.sticker.groupName,
        type: r.sticker.type,
        team: r.sticker.team,
        sortOrder: r.sticker.sortOrder,
        isPromo: r.sticker.isPromo,
        isFoil: r.sticker.isFoil,
        isBaseAlbum: r.sticker.isBaseAlbum,
        collectionScope: r.sticker.collectionScope,
        quantity: r.albumSticker.quantity,
        isMissing: r.albumSticker.isMissing,
        updatedAt: r.albumSticker.updatedAt,
      })),
    }
  })

  // Incrementar quantity (+1)
  app.post('/:id/stickers/:stickerId/increment', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    const stickerId = Number((request.params as any).stickerId)

    if (!albumId || isNaN(albumId) || !stickerId || isNaN(stickerId)) {
      return reply.status(400).send({ error: 'parametros_invalidos' })
    }

    const membership = await getAlbumMembership(albumId, user.id)
    if (!membership) {
      return reply.status(403).send({ error: 'acesso_negado' })
    }

    const result = updateStickerQuantity(albumId, stickerId, 1)
    if (!result) {
      return reply.status(404).send({ error: 'sticker_nao_encontrado' })
    }

    const sticker = db.select({ code: stickers.code }).from(stickers).where(eq(stickers.id, stickerId)).get()

    recordAlbumEvent(albumId, user.id, 'sticker_added', {
      stickerId,
      code: sticker?.code,
      quantityBefore: result.before,
      quantityAfter: result.after,
      delta: 1,
    })

    return { success: true, quantity: result.after, before: result.before }
  })

  // Decrementar quantity (-1, floor 0)
  app.post('/:id/stickers/:stickerId/decrement', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    const stickerId = Number((request.params as any).stickerId)

    if (!albumId || isNaN(albumId) || !stickerId || isNaN(stickerId)) {
      return reply.status(400).send({ error: 'parametros_invalidos' })
    }

    const membership = await getAlbumMembership(albumId, user.id)
    if (!membership) {
      return reply.status(403).send({ error: 'acesso_negado' })
    }

    const result = updateStickerQuantity(albumId, stickerId, -1)
    if (!result) {
      return reply.status(404).send({ error: 'sticker_nao_encontrado' })
    }

    if (result.before !== result.after) {
      const sticker = db.select({ code: stickers.code }).from(stickers).where(eq(stickers.id, stickerId)).get()
      recordAlbumEvent(albumId, user.id, 'sticker_removed', {
        stickerId,
        code: sticker?.code,
        quantityBefore: result.before,
        quantityAfter: result.after,
        delta: -1,
      })
    }

    return { success: true, quantity: result.after, before: result.before }
  })

  // Adição rápida em lote (batch)
  app.post('/:id/stickers/batch', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)

    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const membership = await getAlbumMembership(albumId, user.id)
    if (!membership) {
      return reply.status(403).send({ error: 'acesso_negado' })
    }

    const bodySchema = z.object({
      codes: z.array(z.string().min(1)).min(1),
    })

    const body = bodySchema.parse(request.body)
    const codes = body.codes.map(c => c.toUpperCase().trim()).filter(Boolean)

    // Buscar stickers pelos códigos
    const foundStickers = codes.length > 0
      ? db
          .select()
          .from(stickers)
          .where(inArray(stickers.code, codes))
          .all()
      : []

    const foundCodes = new Map(foundStickers.map(s => [s.code, s.id]))
    const invalidCodes = codes.filter(c => !foundCodes.has(c))
    const validStickerIds = Array.from(foundCodes.values())

    if (validStickerIds.length === 0) {
      return { updated: [], invalid: invalidCodes }
    }

    // Garantir que album_stickers existam para todos
    const existing = db
      .select()
      .from(albumStickers)
      .where(eq(albumStickers.albumId, albumId))
      .all()

    const existingStickerIds = new Set(existing.map(e => e.stickerId))
    const missingStickerIds = validStickerIds.filter(id => !existingStickerIds.has(id))

    if (missingStickerIds.length > 0) {
      // Inicializar os que faltam
      const stickerData = foundStickers.filter(s => missingStickerIds.includes(s.id))
      db.insert(albumStickers).values(
        stickerData.map(s => ({
          albumId,
          stickerId: s.id,
          quantity: 0,
          isMissing: true,
        }))
      ).run()
    }

    // Incrementar todos
    const updated: Array<{ code: string; quantity: number }> = []
    for (const sticker of foundStickers) {
      const result = updateStickerQuantity(albumId, sticker.id, 1)
      if (result) {
        updated.push({ code: sticker.code, quantity: result.after })
        recordAlbumEvent(albumId, user.id, 'sticker_added', {
          stickerId: sticker.id,
          code: sticker.code,
          quantityBefore: result.before,
          quantityAfter: result.after,
          delta: 1,
        })
      }
    }

    return { updated, invalid: invalidCodes }
  })
}
