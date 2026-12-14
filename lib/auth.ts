import NextAuth, { type NextAuthConfig, type Session } from "next-auth"
import type { JWT } from "next-auth/jwt"
import Spotify from "next-auth/providers/spotify"
import { cache } from "react"
import { isTokenExpired, refreshAccessToken } from "@/lib/token"

const SCOPES = "user-top-read user-read-recently-played user-read-private"

type SessionCallback = NonNullable<NonNullable<NextAuthConfig["callbacks"]>["session"]>

function buildConfig(session: SessionCallback): NextAuthConfig {
  return {
    secret: process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET,
    trustHost: true,
    providers: [
      Spotify({
        clientId: process.env.SPOTIFY_CLIENT_ID,
        clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
        authorization: {
          url: "https://accounts.spotify.com/authorize",
          params: { scope: SCOPES },
        },
        checks: ["pkce", "state"],
      }),
    ],
    callbacks: {
      async jwt({ token, account }): Promise<JWT> {
        if (account) {
          return {
            ...token,
            accessToken: account.access_token,
            expiresAt: (account.expires_at ?? 0) * 1000,
            refreshToken: account.refresh_token,
            error: undefined,
          }
        }
        if (!isTokenExpired(token)) return token
        return refreshAccessToken(token, {
          clientId: process.env.SPOTIFY_CLIENT_ID,
          clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
        })
      },
      session,
    },
  }
}

/**
 * Instancia pública: sus handlers responden en /api/auth/*, así que la sesión
 * que arma es la que el navegador puede leer en /api/auth/session. Por eso
 * solo lleva el perfil y el estado de error, nunca el access token.
 */
export const { handlers, auth, signIn, signOut } = NextAuth(
  buildConfig(({ session, token }) => {
    session.error = token.error
    return session
  })
)

interface ServerSession extends Session {
  accessToken?: string
}

/**
 * Instancia interna: misma configuración y misma cookie, pero su sesión sí
 * incluye el access token. Sus handlers no se exportan, así que esa sesión
 * solo existe dentro del servidor.
 */
const internal = NextAuth(
  buildConfig(({ session, token }) => {
    const serverSession: ServerSession = session
    serverSession.accessToken = token.accessToken
    serverSession.error = token.error
    return serverSession
  })
)

/** Sesión del lado del servidor, una sola lectura por request. */
export const getServerSession = cache(async (): Promise<ServerSession | null> => {
  const session: ServerSession | null = await internal.auth()
  return session
})

/** Access token vigente de Spotify, o `null` si no hay sesión utilizable. */
export async function getAccessToken(): Promise<string | null> {
  const session = await getServerSession()
  if (!session || session.error) return null
  return session.accessToken ?? null
}
