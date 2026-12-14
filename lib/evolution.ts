export interface ArtistRanks<T> {
  artist: T
  /** Posición en cada período (1 = primero) o `null` si no aparece. */
  shortRank: number | null
  mediumRank: number | null
  longRank: number | null
}

export type Trend = "new" | "rising" | "falling" | "steady" | "classic" | "rotating"

/**
 * Cruza los tops de los tres períodos en una fila por artista, en el orden
 * en que aparecen (primero el período corto, luego el medio y el largo).
 */
export function buildArtistRanks<T extends { id: string }>(
  short: T[],
  medium: T[],
  long: T[]
): ArtistRanks<T>[] {
  const rankOf = (list: T[], id: string) => {
    const index = list.findIndex((artist) => artist.id === id)
    return index === -1 ? null : index + 1
  }
  const seen = new Set<string>()
  const rows: ArtistRanks<T>[] = []
  for (const artist of [...short, ...medium, ...long]) {
    if (seen.has(artist.id)) continue
    seen.add(artist.id)
    rows.push({
      artist,
      shortRank: rankOf(short, artist.id),
      mediumRank: rankOf(medium, artist.id),
      longRank: rankOf(long, artist.id),
    })
  }
  return rows
}

/**
 * Clasifica a un artista según en qué períodos aparece:
 *
 * - `new`: solo en las últimas 4 semanas.
 * - `rising` / `falling` / `steady`: está en 4 semanas y en 6 meses; se comparan esas posiciones.
 * - `classic`: está en el período largo pero ya no en las últimas 4 semanas.
 * - `rotating`: cualquier otro caso.
 */
export function getTrend({
  shortRank,
  mediumRank,
  longRank,
}: Omit<ArtistRanks<unknown>, "artist">): Trend {
  if (shortRank !== null && mediumRank !== null) {
    if (shortRank < mediumRank) return "rising"
    if (shortRank > mediumRank) return "falling"
    return "steady"
  }
  if (shortRank !== null && longRank === null) return "new"
  if (shortRank === null && longRank !== null) return "classic"
  return "rotating"
}
