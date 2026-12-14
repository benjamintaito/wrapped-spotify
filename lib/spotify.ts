const API = "https://api.spotify.com/v1"

export type TimeRange = "short_term" | "medium_term" | "long_term"

/** Los tres períodos que ofrece Spotify para los tops, con su etiqueta en la interfaz. */
export const TIME_RANGE_OPTIONS: { value: TimeRange; label: string }[] = [
  { value: "short_term", label: "4 semanas" },
  { value: "medium_term", label: "6 meses" },
  { value: "long_term", label: "1 año" },
]

/** Máximo de elementos por petición que aceptan los endpoints usados. */
export const MAX_LIMIT = 50

export function parseTimeRange(value: string | null): TimeRange {
  const match = TIME_RANGE_OPTIONS.find((option) => option.value === value)
  return match ? match.value : "medium_term"
}

export function parseLimit(value: string | null, fallback = 10): number {
  if (value === null || value.trim() === "") return fallback
  const n = Number(value)
  if (!Number.isInteger(n)) return fallback
  return Math.min(Math.max(n, 1), MAX_LIMIT)
}

export interface SpotifyImage {
  url: string
  width: number | null
  height: number | null
}

export interface SpotifyTrack {
  id: string
  name: string
  artists: { id: string; name: string }[]
  album: { name: string; images: SpotifyImage[] }
  duration_ms: number
  external_urls: { spotify: string }
  /** Spotify dejó de enviarlo en febrero de 2026; se muestra solo si viene. */
  popularity?: number
}

export interface SpotifyArtist {
  id: string
  name: string
  images: SpotifyImage[]
  external_urls: { spotify: string }
  /** Siempre es un arreglo: si Spotify no lo envía, queda vacío. */
  genres: string[]
  /** Spotify dejó de enviarlo en febrero de 2026; se muestra solo si viene. */
  followers?: { total: number }
}

export interface SpotifyRecentlyPlayed {
  track: SpotifyTrack
  played_at: string
}

export class SpotifyApiError extends Error {
  constructor(
    readonly status: number,
    /** Segundos indicados por Spotify en `Retry-After`, cuando responde 429. */
    readonly retryAfter?: number
  ) {
    super(`Spotify API ${status}`)
    this.name = "SpotifyApiError"
  }
}

export function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined
  const seconds = Number(value)
  return Number.isFinite(seconds) && seconds >= 0 ? Math.ceil(seconds) : undefined
}

async function spotifyFetch<T>(path: string, token: string): Promise<T> {
  // Datos por usuario: nunca van a la caché compartida de Next.
  const res = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  })
  if (!res.ok) {
    throw new SpotifyApiError(res.status, parseRetryAfter(res.headers.get("Retry-After")))
  }
  return res.json()
}

type RawArtist = Omit<SpotifyArtist, "genres" | "images"> & {
  genres?: string[] | null
  images?: SpotifyImage[] | null
}

/** Deja los campos que Spotify puede omitir en una forma segura para la interfaz. */
export function normalizeArtist(raw: RawArtist): SpotifyArtist {
  return { ...raw, genres: raw.genres ?? [], images: raw.images ?? [] }
}

export async function getTopTracks(token: string, range: TimeRange, limit = 10) {
  const data = await spotifyFetch<{ items?: SpotifyTrack[] }>(
    `/me/top/tracks?time_range=${range}&limit=${limit}`,
    token
  )
  return data.items ?? []
}

export async function getTopArtists(token: string, range: TimeRange, limit = 10) {
  const data = await spotifyFetch<{ items?: RawArtist[] }>(
    `/me/top/artists?time_range=${range}&limit=${limit}`,
    token
  )
  return (data.items ?? []).map(normalizeArtist)
}

export async function getRecentlyPlayed(token: string, limit = MAX_LIMIT) {
  const data = await spotifyFetch<{ items?: SpotifyRecentlyPlayed[] }>(
    `/me/player/recently-played?limit=${limit}`,
    token
  )
  // Un episodio de podcast puede llegar sin `track`; no sirve para las estadísticas.
  return (data.items ?? []).filter((item) => item.track)
}
