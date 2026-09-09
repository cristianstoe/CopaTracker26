import { and, eq, isNull, or } from 'drizzle-orm'
import { db } from '../db/index.js'
import { accounts, users } from '../db/schema.js'

type AccountWithGoogleToken = {
  providerId?: string | null
  userId?: string | null
  idToken?: string | null
}

function decodeGooglePicture(idToken?: string | null): string | null {
  if (!idToken) return null

  try {
    const [, payload] = idToken.split('.')
    if (!payload) return null

    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      picture?: unknown
    }

    return typeof parsed.picture === 'string' && parsed.picture.startsWith('https://')
      ? parsed.picture
      : null
  } catch {
    return null
  }
}

export async function fillMissingGoogleProfileImageFromAccount(account: AccountWithGoogleToken) {
  if (account.providerId !== 'google' || !account.userId) return null

  const picture = decodeGooglePicture(account.idToken)
  if (!picture) return null

  await db
    .update(users)
    .set({ image: picture, updatedAt: new Date() })
    .where(and(
      eq(users.id, account.userId),
      or(isNull(users.image), eq(users.image, '')),
    ))

  return picture
}

export async function fillMissingGoogleProfileImageForUser(userId: string, currentImage?: string | null) {
  if (currentImage) return currentImage

  const googleAccounts = await db
    .select({
      providerId: accounts.providerId,
      userId: accounts.userId,
      idToken: accounts.idToken,
    })
    .from(accounts)
    .where(and(eq(accounts.userId, userId), eq(accounts.providerId, 'google')))

  for (const account of googleAccounts) {
    const picture = await fillMissingGoogleProfileImageFromAccount(account)
    if (picture) return picture
  }

  return currentImage ?? null
}
