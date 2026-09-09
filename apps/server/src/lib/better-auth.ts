import bcrypt from 'bcrypt'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '../db/index.js'
import { accounts, sessions, users, verifications } from '../db/schema.js'
import { env } from './env.js'
import { fillMissingGoogleProfileImageFromAccount } from './profile-image.js'

function withAuthPath(originOrBaseUrl: string) {
  const normalized = originOrBaseUrl.replace(/\/$/, '')
  return normalized.endsWith('/api/auth') ? normalized : `${normalized}/api/auth`
}

function originOnly(url: string) {
  try {
    return new URL(url).origin
  } catch {
    return url
  }
}

const authBaseURL = withAuthPath(
  env.BETTER_AUTH_URL || `http://localhost:${env.PORT}`
)

const trustedOrigins = [
  env.CLIENT_ORIGIN ? originOnly(env.CLIENT_ORIGIN) : '',
  env.BETTER_AUTH_URL ? originOnly(env.BETTER_AUTH_URL) : '',
  'http://localhost:5173',
  'http://localhost:3000',
  'http://localhost:3030',
].filter(Boolean)

export const auth = betterAuth({
  baseURL: authBaseURL,
  secret: env.BETTER_AUTH_SECRET || env.SESSION_SECRET,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications,
    },
  }),
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    changePassword: {
      enabled: true,
    },
    password: {
      hash: (password) => bcrypt.hash(password, 12),
      verify: ({ password, hash }) => bcrypt.compare(password, hash),
    },
  },
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  socialProviders:
    env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {},
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ['google'],
      allowDifferentEmails: false,
    },
  },
  databaseHooks: {
    account: {
      create: {
        after: async (account) => {
          await fillMissingGoogleProfileImageFromAccount(account)
        },
      },
      update: {
        after: async (account) => {
          await fillMissingGoogleProfileImageFromAccount(account)
        },
      },
    },
  },
})
