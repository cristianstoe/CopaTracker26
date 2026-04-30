import { db } from '../db/index.js'
import { albumStickers, stickers, albumEvents } from '../db/schema.js'
import { eq, and } from 'drizzle-orm'

/**
 * Inicializa album_stickers para um álbum recém-criado.
 * Insere todos os stickers do tipo MAIN_ALBUM com quantity=0.
 */
export async function initializeAlbumStickers(albumId: number) {
  const mainAlbumStickers = db
    .select({ id: stickers.id })
    .from(stickers)
    .where(eq(stickers.collectionScope, 'MAIN_ALBUM'))
    .all()

  if (mainAlbumStickers.length === 0) return

  // Batch insert
  const batchSize = 100
  for (let i = 0; i < mainAlbumStickers.length; i += batchSize) {
    const batch = mainAlbumStickers.slice(i, i + batchSize)
    db.insert(albumStickers).values(
      batch.map(s => ({
        albumId,
        stickerId: s.id,
        quantity: 0,
        isMissing: true,
      }))
    ).run()
  }
}

/**
 * Registra um evento no histórico do álbum.
 */
export function recordAlbumEvent(
  albumId: number,
  userId: number | null,
  type: 'sticker_added' | 'sticker_removed' | 'member_joined' | 'member_left' | 'album_created' | 'album_updated',
  payload?: Record<string, any>
) {
  db.insert(albumEvents).values({
    albumId,
    userId,
    type,
    payload: payload ? JSON.stringify(payload) : undefined,
  }).run()
}

/**
 * Atualiza quantity de um sticker no álbum.
 * Retorna a quantity anterior e a nova quantity.
 */
export function updateStickerQuantity(
  albumId: number,
  stickerId: number,
  delta: number
): { before: number; after: number } | null {
  const existing = db
    .select()
    .from(albumStickers)
    .where(and(eq(albumStickers.albumId, albumId), eq(albumStickers.stickerId, stickerId)))
    .get()

  if (!existing) return null

  const before = existing.quantity
  const after = Math.max(0, before + delta)

  db.update(albumStickers)
    .set({
      quantity: after,
      isMissing: after === 0,
      updatedAt: new Date(),
    })
    .where(eq(albumStickers.id, existing.id))
    .run()

  return { before, after }
}
