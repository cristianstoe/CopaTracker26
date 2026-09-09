import { db } from '../db/index.js'
import { albumStickers, stickers, albumEvents, albumMembers } from '../db/schema.js'
import { eq, and, inArray, sql } from 'drizzle-orm'

/**
 * Inicializa album_stickers para um álbum recém-criado.
 * Insere o álbum principal e extras rastreáveis com quantity=0.
 */
export async function initializeAlbumStickers(albumId: number, collectionId: number) {
  const catalogStickers = await db
    .select({ id: stickers.id })
    .from(stickers)
    .where(and(
      eq(stickers.collectionId, collectionId),
      eq(stickers.isEnabled, true),
      inArray(stickers.collectionScope, ['MAIN_ALBUM', 'OPTIONAL_EXTRA'])
    ))

  if (catalogStickers.length === 0) return

  const batchSize = 100
  for (let i = 0; i < catalogStickers.length; i += batchSize) {
    const batch = catalogStickers.slice(i, i + batchSize)
    await db.insert(albumStickers).values(
      batch.map(s => ({
        albumId,
        stickerId: s.id,
        quantity: 0,
        isMissing: true,
      }))
    )
  }
}

/**
 * Registra um evento no histórico do álbum.
 */
export async function recordAlbumEvent(
  albumId: number,
  userId: string | null,
  type: 'sticker_added' | 'sticker_removed' | 'member_joined' | 'member_left' | 'album_created' | 'album_updated',
  payload?: Record<string, any>
) {
  await db.insert(albumEvents).values({
    albumId,
    userId,
    type,
    payload: payload ? JSON.stringify(payload) : undefined,
  })
}

/**
 * Atualiza quantity de um sticker no álbum.
 * Retorna a quantity anterior e a nova quantity.
 */
export async function updateStickerQuantity(
  albumId: number,
  stickerId: number,
  delta: number
): Promise<{ before: number; after: number } | null> {
  const [row] = await db.execute<{ before: number; after: number }>(sql`
    with candidate as (
      select ${albumStickers.id} as id, ${albumStickers.quantity} as quantity
      from ${albumStickers}
      where ${albumStickers.albumId} = ${albumId}
        and ${albumStickers.stickerId} = ${stickerId}
      limit 1
    ),
    updated as (
      update ${albumStickers}
      set
        quantity = greatest(0, candidate.quantity + ${delta}),
        is_missing = greatest(0, candidate.quantity + ${delta}) = 0,
        updated_at = now()
      from candidate
      where ${albumStickers.id} = candidate.id
      returning candidate.quantity as before_quantity, ${albumStickers.quantity} as after_quantity
    )
    select before_quantity::int as "before", after_quantity::int as "after"
    from updated
  `)

  return row ?? null
}

export async function updateStickerQuantityForMember(
  albumId: number,
  userId: string,
  stickerId: number,
  delta: number,
  eventType: 'sticker_added' | 'sticker_removed'
): Promise<{ before: number; after: number; code: string } | null> {
  const [row] = await db.execute<{ before: number; after: number; code: string }>(sql`
    with candidate as (
      select
        ${albumStickers.id} as id,
        ${albumStickers.quantity} as quantity,
        ${stickers.code} as code
      from ${albumStickers}
      inner join ${stickers} on ${stickers.id} = ${albumStickers.stickerId}
      where ${albumStickers.albumId} = ${albumId}
        and ${albumStickers.stickerId} = ${stickerId}
        and exists (
          select 1
          from ${albumMembers}
          where ${albumMembers.albumId} = ${albumId}
            and ${albumMembers.userId} = ${userId}
        )
      limit 1
    ),
    updated as (
      update ${albumStickers}
      set
        quantity = greatest(0, candidate.quantity + ${delta}),
        is_missing = greatest(0, candidate.quantity + ${delta}) = 0,
        updated_at = now()
      from candidate
      where ${albumStickers.id} = candidate.id
      returning
        candidate.quantity as before_quantity,
        ${albumStickers.quantity} as after_quantity,
        candidate.code
    ),
    inserted_event as (
      insert into ${albumEvents} (album_id, user_id, type, payload)
      select
        ${albumId}::integer,
        ${userId}::text,
        ${eventType}::text,
        jsonb_build_object(
          'stickerId', ${stickerId}::integer,
          'code', code,
          'quantityBefore', before_quantity,
          'quantityAfter', after_quantity,
          'delta', ${delta}::integer
        )::text
      from updated
      where ${delta}::integer > 0 or before_quantity <> after_quantity
      returning id
    )
    select before_quantity::int as "before", after_quantity::int as "after", code
    from updated
  `)

  return row ?? null
}
