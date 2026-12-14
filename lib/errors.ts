import { SpotifyApiError } from "@/lib/spotify"

export interface ErrorDescription {
  /** Código HTTP con el que responde la ruta interna. */
  status: number
  /** Mensaje en español para mostrar a la persona. */
  message: string
  retryAfter?: number
}

/** Convierte un error al consultar Spotify en un código HTTP y un mensaje legible. */
export function describeSpotifyError(error: unknown): ErrorDescription {
  if (!(error instanceof SpotifyApiError)) {
    return { status: 502, message: "No se pudo conectar con Spotify. Intenta de nuevo." }
  }
  switch (error.status) {
    case 401:
      return {
        status: 401,
        message: "Spotify rechazó la sesión. Cierra sesión y vuelve a conectar tu cuenta.",
      }
    case 403:
      return {
        status: 403,
        message:
          "Spotify no autorizó esta cuenta. La app está en modo desarrollo y solo funciona para las cuentas agregadas por su dueño.",
      }
    case 429:
      return {
        status: 429,
        message:
          error.retryAfter === undefined
            ? "Spotify está limitando las peticiones. Intenta de nuevo en un momento."
            : `Spotify está limitando las peticiones. Intenta de nuevo en ${error.retryAfter} s.`,
        retryAfter: error.retryAfter,
      }
    default:
      return { status: 502, message: `Spotify respondió con un error (${error.status}).` }
  }
}
