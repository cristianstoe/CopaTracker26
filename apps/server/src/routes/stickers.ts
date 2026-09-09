import type { FastifyInstance } from 'fastify'
import { z } from 'zod'
import { db } from '../db/index.js'
import { stickers, albumStickers, albums, albumMembers, users } from '../db/schema.js'
import { eq, and, like, or, sql, gte, inArray, count } from 'drizzle-orm'
import { requireAuth } from '../plugins/auth.js'
import { getAlbumMembership } from '../lib/albums.js'
import { recordAlbumEvent, updateStickerQuantity, updateStickerQuantityForMember } from '../lib/stickers.js'
import { isUserPremium } from '../lib/payments.js'

const querySchema = z.object({
  search: z.string().optional(),
  section: z.string().optional(),
  team: z.string().optional(),
  type: z.string().optional(),
  status: z.enum(['all', 'missing', 'owned', 'duplicate']).optional().default('all'),
})

function normalizeStickerCode(code: string) {
  return code.trim().toUpperCase().replace(/^CC-LAM(\d+)$/, 'CC$1')
}

export async function stickerRoutes(app: FastifyInstance) {
  app.get('/:id/stickers/catalog', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const results = await db
      .select({
        albumId: albums.id,
        albumName: albums.name,
        albumRole: albumMembers.role,
        collectionId: albums.collectionId,
        id: stickers.id,
        code: stickers.code,
        title: stickers.title,
        section: stickers.section,
        groupName: stickers.groupName,
        type: stickers.type,
        team: stickers.team,
        sortOrder: stickers.sortOrder,
        isPromo: stickers.isPromo,
        isFoil: stickers.isFoil,
        isBaseAlbum: stickers.isBaseAlbum,
        collectionScope: stickers.collectionScope,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .innerJoin(albumStickers, eq(albumStickers.albumId, albums.id))
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, user.id)))
      .orderBy(stickers.sortOrder)

    if (results.length === 0) {
      const membership = await getAlbumMembership(albumId, user.id)
      if (!membership) {
        return reply.status(403).send({ error: 'acesso_negado' })
      }
    }

    reply.header('Cache-Control', 'private, no-cache, max-age=0, must-revalidate')
    return {
      album: {
        id: albumId,
        name: results[0]?.albumName || 'Álbum',
        role: results[0]?.albumRole,
        collectionId: results[0]?.collectionId,
      },
      stickers: results.map(r => ({
        id: r.id,
        code: r.code,
        title: r.title,
        section: r.section,
        groupName: r.groupName,
        type: r.type,
        team: r.team,
        sortOrder: r.sortOrder,
        isPromo: r.isPromo,
        isFoil: r.isFoil,
        isBaseAlbum: r.isBaseAlbum,
        collectionScope: r.collectionScope,
      })),
    }
  })

  app.get('/:id/stickers/quantities', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const results = await db
      .select({
        albumId: albums.id,
        albumName: albums.name,
        albumRole: albumMembers.role,
        stickerId: albumStickers.stickerId,
        quantity: albumStickers.quantity,
        collectionScope: stickers.collectionScope,
      })
      .from(albumMembers)
      .innerJoin(albums, eq(albums.id, albumMembers.albumId))
      .innerJoin(albumStickers, eq(albumStickers.albumId, albums.id))
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, user.id)))

    if (results.length === 0) {
      const membership = await getAlbumMembership(albumId, user.id)
      if (!membership) {
        return reply.status(403).send({ error: 'acesso_negado' })
      }
    }

    const mainResults = results.filter(r => r.collectionScope === 'MAIN_ALBUM')
    const totalMain = mainResults.length
    const obtained = mainResults.filter(r => r.quantity > 0).length
    const missing = totalMain - obtained
    const duplicates = mainResults.reduce((sum, r) => sum + Math.max(0, r.quantity - 1), 0)
    const percent = totalMain > 0 ? Math.round((obtained / totalMain) * 100) : 0

    reply.header('Cache-Control', 'private, max-age=30, stale-while-revalidate=120')
    return {
      album: {
        id: albumId,
        name: results[0]?.albumName || 'Álbum',
        role: results[0]?.albumRole,
      },
      quantities: results.map(r => ({
        stickerId: r.stickerId,
        quantity: r.quantity,
      })),
      stats: {
        totalMain,
        obtained,
        missing,
        duplicates,
        percent,
      },
    }
  })

  // Listar stickers do álbum com quantity atual
  app.get('/:id/stickers', async (request, reply) => {
    if (!requireAuth(request, reply)) return
    const user = request.user!
    const albumId = Number((request.params as any).id)
    if (!albumId || isNaN(albumId)) {
      return reply.status(400).send({ error: 'album_id_invalido' })
    }

    const query = querySchema.parse(request.query)

    // Construir filtros
    const conditions: any[] = [
      eq(albumStickers.albumId, albumId),
      eq(albumMembers.userId, user.id),
    ]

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

    const results = await db
      .select({
        albumName: albums.name,
        albumRole: albumMembers.role,
        id: stickers.id,
        code: stickers.code,
        title: stickers.title,
        section: stickers.section,
        groupName: stickers.groupName,
        type: stickers.type,
        team: stickers.team,
        sortOrder: stickers.sortOrder,
        isPromo: stickers.isPromo,
        isFoil: stickers.isFoil,
        isBaseAlbum: stickers.isBaseAlbum,
        collectionScope: stickers.collectionScope,
        quantity: albumStickers.quantity,
        isMissing: albumStickers.isMissing,
      })
      .from(albumStickers)
      .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
      .innerJoin(albumMembers, eq(albumMembers.albumId, albumStickers.albumId))
      .innerJoin(albums, eq(albums.id, albumStickers.albumId))
      .where(whereClause)
      .orderBy(stickers.sortOrder)

    let emptyAlbum: { name: string; role: string } | null = null
    if (results.length === 0) {
      const [membership] = await db
        .select({
          name: albums.name,
          role: albumMembers.role,
        })
        .from(albumMembers)
        .innerJoin(albums, eq(albums.id, albumMembers.albumId))
        .where(and(eq(albumMembers.albumId, albumId), eq(albumMembers.userId, user.id)))
        .limit(1)
      if (!membership) {
        return reply.status(403).send({ error: 'acesso_negado' })
      }
      emptyAlbum = membership
    }

    return {
      album: {
        id: albumId,
        name: results[0]?.albumName || emptyAlbum?.name || 'Álbum',
        role: results[0]?.albumRole || emptyAlbum?.role,
      },
      stickers: results.map(r => ({
        id: r.id,
        code: r.code,
        title: r.title,
        section: r.section,
        groupName: r.groupName,
        type: r.type,
        team: r.team,
        sortOrder: r.sortOrder,
        isPromo: r.isPromo,
        isFoil: r.isFoil,
        isBaseAlbum: r.isBaseAlbum,
        collectionScope: r.collectionScope,
        quantity: r.quantity,
        isMissing: r.isMissing,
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

    // ── Paywall: limited albums can only have 325 active stickers ──
    const [album] = await db.select().from(albums).where(eq(albums.id, albumId)).limit(1)
    if (album?.isLimited) {
      // Check current sticker quantity
      const [current] = await db
        .select({
          quantity: albumStickers.quantity,
          collectionScope: stickers.collectionScope,
        })
        .from(albumStickers)
        .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
        .where(and(eq(albumStickers.albumId, albumId), eq(albumStickers.stickerId, stickerId)))
        .limit(1)

      // Only block if trying to activate a new sticker (quantity was 0)
      if ((!current || current.quantity === 0) && current?.collectionScope === 'MAIN_ALBUM') {
        const [activeCount] = await db
          .select({ count: count() })
          .from(albumStickers)
          .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
          .where(and(
            eq(albumStickers.albumId, albumId),
            gte(albumStickers.quantity, 1),
            eq(stickers.collectionScope, 'MAIN_ALBUM')
          ))
        const totalActive = Number(activeCount?.count || 0)
        if (totalActive >= 325) {
          return reply.status(403).send({
            error: 'premium_required',
            limit: 'max_stickers',
            message: 'O álbum gratuito tem limite de 325 figurinhas. Assine Premium para liberar o álbum completo.',
            upgradeUrl: '/premium',
          })
        }
      }
    }

    const result = await updateStickerQuantityForMember(albumId, user.id, stickerId, 1, 'sticker_added')
    if (!result) {
      const membership = await getAlbumMembership(albumId, user.id)
      if (!membership) {
        return reply.status(403).send({ error: 'acesso_negado' })
      }
      return reply.status(404).send({ error: 'sticker_nao_encontrado' })
    }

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

    const result = await updateStickerQuantityForMember(albumId, user.id, stickerId, -1, 'sticker_removed')
    if (!result) {
      const membership = await getAlbumMembership(albumId, user.id)
      if (!membership) {
        return reply.status(403).send({ error: 'acesso_negado' })
      }
      return reply.status(404).send({ error: 'sticker_nao_encontrado' })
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
    const codes = body.codes.map(normalizeStickerCode).filter(Boolean)

    // Buscar somente stickers que fazem parte deste álbum.
    const foundStickers = codes.length > 0
      ? await db
          .select({
            id: stickers.id,
            code: stickers.code,
          })
          .from(albumStickers)
          .innerJoin(stickers, eq(stickers.id, albumStickers.stickerId))
          .where(and(eq(albumStickers.albumId, albumId), inArray(stickers.code, codes)))
      : []

    const foundCodes = new Map(foundStickers.map(s => [s.code, s.id]))
    const invalidCodes = codes.filter(c => !foundCodes.has(c))
    const validStickerIds = Array.from(foundCodes.values())

    if (validStickerIds.length === 0) {
      return { updated: [], invalid: invalidCodes }
    }

    // Incrementar todos
    const updated: Array<{ code: string; quantity: number }> = []
    for (const sticker of foundStickers) {
      const result = await updateStickerQuantity(albumId, sticker.id, 1)
      if (result) {
        updated.push({ code: sticker.code, quantity: result.after })
        await recordAlbumEvent(albumId, user.id, 'sticker_added', {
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
