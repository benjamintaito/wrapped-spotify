import { getAccessToken } from "@/lib/auth"
import { describeSpotifyError } from "@/lib/errors"

/**
 * Envuelve una ruta que consulta Spotify: exige sesión, entrega el access
 * token al handler y traduce los errores de Spotify a una respuesta JSON
 * `{ error }` con el código HTTP que corresponde.
 */
export async function withSpotifyToken<T>(handler: (token: string) => Promise<T>): Promise<Response> {
  const headers = { "Cache-Control": "private, no-store" }

  const token = await getAccessToken()
  if (!token) {
    return Response.json(
      { error: "Tu sesión expiró. Vuelve a conectar tu cuenta de Spotify." },
      { status: 401, headers }
    )
  }

  try {
    return Response.json(await handler(token), { headers })
  } catch (error) {
    const { status, message, retryAfter } = describeSpotifyError(error)
    return Response.json(
      { error: message },
      {
        status,
        headers: retryAfter === undefined ? headers : { ...headers, "Retry-After": String(retryAfter) },
      }
    )
  }
}
