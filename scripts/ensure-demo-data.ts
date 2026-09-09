import { db } from '../apps/server/src/db/index.js'
import { users, albums, albumMembers, collections } from '../apps/server/src/db/schema.js'
import { eq } from 'drizzle-orm'
import { generateInviteCode } from '../apps/server/src/lib/albums.js'
import { initializeAlbumStickers, recordAlbumEvent } from '../apps/server/src/lib/stickers.js'

const DEMO_USER_ID = 'demo-user'
const DEMO_USER_NAME = 'Demo User'
const DEMO_USER_EMAIL = 'demo@example.com'

async function ensureDemoUser() {
  const [existing] = await db
    .select()
    .from(users)
    .where(eq(users.id, DEMO_USER_ID))
    .limit(1)

  if (existing) {
    console.log('Demo user already exists:', existing.id)
    return existing
  }

  const [user] = await db
    .insert(users)
    .values({
      id: DEMO_USER_ID,
      name: DEMO_USER_NAME,
      email: DEMO_USER_EMAIL,
      emailVerified: true,
      image: null,
      planStatus: 'premium',
    })
    .returning()

  console.log('Created demo user:', user.id)
  return user
}

async function ensureDemoAlbum(userId: string) {
  const [existingAlbum] = await db
    .select({ albumId: albumMembers.albumId })
    .from(albumMembers)
    .where(eq(albumMembers.userId, userId))
    .limit(1)

  if (existingAlbum) {
    console.log('Demo album already exists:', existingAlbum.albumId)
    return existingAlbum.albumId
  }

  const [collection] = await db.select().from(collections).limit(1)
  if (!collection) {
    throw new Error('No collection found. Run seed first.')
  }

  const [album] = await db
    .insert(albums)
    .values({
      name: 'Meu Álbum Demo',
      collectionId: collection.id,
      inviteCode: generateInviteCode(),
      isLimited: false,
    })
    .returning()

  await db.insert(albumMembers).values({
    albumId: album.id,
    userId,
    role: 'owner',
  })

  await initializeAlbumStickers(album.id, collection.id)
  await recordAlbumEvent(album.id, userId, 'album_created', { name: album.name })

  console.log('Created demo album:', album.id)
  return album.id
}

async function main() {
  try {
    const user = await ensureDemoUser()
    await ensureDemoAlbum(user.id)
    console.log('Demo data ready!')
  } catch (err) {
    console.error('Failed to ensure demo data:', err)
    process.exit(1)
  } finally {
    await db.$client.end()
  }
}

main()
