import type { SpotifyArtist, SpotifyRecentlyPlayed } from "@/lib/spotify"

/**
 * Cuenta en cuántos artistas aparece cada género y los ordena de más a menos.
 * Los empates se resuelven por orden alfabético para que el resultado sea estable.
 */
export function computeTopGenres(
  artists: Pick<SpotifyArtist, "genres">[]
): { genre: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const artist of artists) {
    // Un género repetido dentro del mismo artista cuenta una sola vez.
    for (const genre of new Set(artist.genres)) {
      counts.set(genre, (counts.get(genre) ?? 0) + 1)
    }
  }
  return Array.from(counts, ([genre, count]) => ({ genre, count })).sort(
    (a, b) => b.count - a.count || a.genre.localeCompare(b.genre)
  )
}

export function msToMinutes(ms: number): number {
  return Math.round(ms / 60000)
}

/** Reproducciones por hora del día (0–23), en la zona horaria de quien lo ejecuta. */
export function groupByHour(items: Pick<SpotifyRecentlyPlayed, "played_at">[]) {
  const counts = new Array<number>(24).fill(0)
  for (const item of items) {
    const date = new Date(item.played_at)
    if (!Number.isNaN(date.getTime())) counts[date.getHours()]++
  }
  return counts.map((count, hour) => ({ hour, count }))
}

/** Reproducciones por día de la semana (0 = domingo), en la zona horaria local. */
export function groupByDay(items: Pick<SpotifyRecentlyPlayed, "played_at">[]) {
  const counts = new Array<number>(7).fill(0)
  for (const item of items) {
    const date = new Date(item.played_at)
    if (!Number.isNaN(date.getTime())) counts[date.getDay()]++
  }
  return counts.map((count, day) => ({ day, count }))
}

/** El primer elemento con el mayor `count`, o `null` si todos están en cero. */
export function findPeak<T extends { count: number }>(buckets: T[]): T | null {
  let peak: T | null = null
  for (const bucket of buckets) {
    if (bucket.count > 0 && (peak === null || bucket.count > peak.count)) peak = bucket
  }
  return peak
}

export function formatHour(hour: number): string {
  if (hour === 0) return "12am"
  if (hour < 12) return `${hour}am`
  if (hour === 12) return "12pm"
  return `${hour - 12}pm`
}

export function countUniqueArtists(items: SpotifyRecentlyPlayed[]): number {
  return new Set(items.flatMap((item) => item.track.artists.map((artist) => artist.id))).size
}

export function totalDurationMs(items: SpotifyRecentlyPlayed[]): number {
  return items.reduce((sum, item) => sum + item.track.duration_ms, 0)
}

/** La canción que más veces aparece en el historial, solo si se repite. */
export function mostRepeatedTrack(
  items: SpotifyRecentlyPlayed[]
): { name: string; artist: string; count: number } | null {
  const counts = new Map<string, { name: string; artist: string; count: number }>()
  for (const { track } of items) {
    const entry = counts.get(track.id)
    if (entry) entry.count++
    else counts.set(track.id, { name: track.name, artist: track.artists[0]?.name ?? "", count: 1 })
  }
  let top: { name: string; artist: string; count: number } | null = null
  for (const entry of counts.values()) {
    if (entry.count > 1 && (top === null || entry.count > top.count)) top = entry
  }
  return top
}
