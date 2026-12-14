/**
 * Manejo del token de Spotify guardado en el JWT de sesión.
 * Sin dependencias de Next ni de Auth.js para poder probarlo aislado.
 */

export const TOKEN_ENDPOINT = "https://accounts.spotify.com/api/token"

/** Margen para no usar un token que vence mientras la petición va en camino. */
export const EXPIRY_MARGIN_MS = 60_000

export const REFRESH_ERROR = "RefreshAccessTokenError"

export interface SpotifyToken {
  accessToken?: string
  /** Vencimiento del access token, en milisegundos desde epoch. */
  expiresAt?: number
  refreshToken?: string
  error?: string
  [key: string]: unknown
}

interface RefreshDeps {
  clientId: string | undefined
  clientSecret: string | undefined
  fetchFn?: typeof fetch
  now?: () => number
}

export function isTokenExpired(token: SpotifyToken, now = Date.now()): boolean {
  if (!token.accessToken || typeof token.expiresAt !== "number") return true
  return now >= token.expiresAt - EXPIRY_MARGIN_MS
}

/**
 * Pide un access token nuevo con el refresh token.
 *
 * - Si resulta, devuelve el token actualizado y sin `error`.
 * - Si Spotify rechaza el refresh token (4xx), lo descarta: el usuario tiene
 *   que volver a iniciar sesión y no tiene sentido reintentar.
 * - Si el fallo es transitorio (red, 5xx), conserva el refresh token para
 *   reintentar en la próxima petición.
 */
export async function refreshAccessToken<T extends SpotifyToken>(
  token: T,
  { clientId, clientSecret, fetchFn = fetch, now = Date.now }: RefreshDeps
): Promise<T> {
  if (!token.refreshToken || !clientId || !clientSecret) {
    return { ...token, error: REFRESH_ERROR }
  }

  let res: Response
  try {
    res = await fetchFn(TOKEN_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: token.refreshToken,
      }),
      cache: "no-store",
    })
  } catch {
    return { ...token, error: REFRESH_ERROR }
  }

  if (res.status >= 400 && res.status < 500) {
    return { ...token, refreshToken: undefined, error: REFRESH_ERROR }
  }
  if (!res.ok) return { ...token, error: REFRESH_ERROR }

  const data = (await res.json().catch(() => null)) as {
    access_token?: string
    expires_in?: number
    refresh_token?: string
  } | null
  if (!data?.access_token || typeof data.expires_in !== "number") {
    return { ...token, error: REFRESH_ERROR }
  }

  return {
    ...token,
    accessToken: data.access_token,
    expiresAt: now() + data.expires_in * 1000,
    // Spotify solo manda un refresh token nuevo a veces; si no, sigue valiendo el anterior.
    refreshToken: data.refresh_token ?? token.refreshToken,
    error: undefined,
  }
}
