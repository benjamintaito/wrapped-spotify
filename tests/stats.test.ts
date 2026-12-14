import { describe, expect, it } from "vitest"
import type { SpotifyRecentlyPlayed } from "@/lib/spotify"
import {
  computeTopGenres,
  countUniqueArtists,
  findPeak,
  formatHour,
  groupByDay,
  groupByHour,
  mostRepeatedTrack,
  msToMinutes,
  totalDurationMs,
} from "@/lib/stats"

/** Una reproducción a la hora local indicada, como la entrega Spotify (ISO en UTC). */
function play(
  trackId: string,
  local: { day: number; hour: number },
  extra: { artists?: string[]; durationMs?: number } = {}
): SpotifyRecentlyPlayed {
  // Enero de 2026: el día 4 es domingo, así que `day` 4–10 cubre domingo a sábado.
  const date = new Date(2026, 0, local.day, local.hour, 15)
  return {
    played_at: date.toISOString(),
    track: {
      id: trackId,
      name: `Canción ${trackId}`,
      artists: (extra.artists ?? ["x"]).map((id) => ({ id, name: `Artista ${id}` })),
      album: { name: "Álbum", images: [] },
      duration_ms: extra.durationMs ?? 180_000,
      external_urls: { spotify: `https://open.spotify.com/track/${trackId}` },
    },
  }
}

describe("computeTopGenres", () => {
  it("cuenta artistas por género y ordena de más a menos", () => {
    const result = computeTopGenres([
      { genres: ["rock", "indie"] },
      { genres: ["rock"] },
      { genres: ["pop", "rock"] },
    ])
    expect(result[0]).toEqual({ genre: "rock", count: 3 })
    expect(result).toHaveLength(3)
  })

  it("resuelve los empates por orden alfabético", () => {
    const result = computeTopGenres([{ genres: ["trap", "cumbia"] }, { genres: ["bolero"] }])
    expect(result.map((g) => g.genre)).toEqual(["bolero", "cumbia", "trap"])
  })

  it("no cuenta dos veces un género repetido en el mismo artista", () => {
    expect(computeTopGenres([{ genres: ["rock", "rock"] }])).toEqual([{ genre: "rock", count: 1 }])
  })

  it("devuelve una lista vacía si ningún artista trae géneros", () => {
    expect(computeTopGenres([])).toEqual([])
    expect(computeTopGenres([{ genres: [] }, { genres: [] }])).toEqual([])
  })
})

describe("groupByHour", () => {
  it("devuelve las 24 horas, también las que no tienen reproducciones", () => {
    const buckets = groupByHour([])
    expect(buckets).toHaveLength(24)
    expect(buckets.every((b) => b.count === 0)).toBe(true)
    expect(buckets[23].hour).toBe(23)
  })

  it("agrupa por hora local", () => {
    const buckets = groupByHour([
      play("a", { day: 5, hour: 9 }),
      play("b", { day: 6, hour: 9 }),
      play("c", { day: 5, hour: 0 }),
      play("d", { day: 5, hour: 23 }),
    ])
    expect(buckets[9].count).toBe(2)
    expect(buckets[0].count).toBe(1)
    expect(buckets[23].count).toBe(1)
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(4)
  })

  it("ignora fechas que no se pueden interpretar", () => {
    const buckets = groupByHour([{ played_at: "no es una fecha" }])
    expect(buckets.reduce((sum, b) => sum + b.count, 0)).toBe(0)
  })
})

describe("groupByDay", () => {
  it("agrupa por día de la semana con el domingo en 0", () => {
    const buckets = groupByDay([
      play("a", { day: 4, hour: 12 }), // domingo
      play("b", { day: 5, hour: 12 }), // lunes
      play("c", { day: 12, hour: 12 }), // lunes siguiente
      play("d", { day: 10, hour: 12 }), // sábado
    ])
    expect(buckets.map((b) => b.count)).toEqual([1, 2, 0, 0, 0, 0, 1])
  })

  it("una reproducción justo antes de medianoche cuenta en su día local", () => {
    const buckets = groupByDay([play("a", { day: 10, hour: 23 })])
    expect(buckets[6].count).toBe(1)
  })
})

describe("findPeak", () => {
  it("devuelve el intervalo con más reproducciones", () => {
    expect(findPeak([{ count: 1 }, { count: 5 }, { count: 3 }])).toEqual({ count: 5 })
  })

  it("ante un empate se queda con el primero", () => {
    const peak = findPeak([
      { hour: 8, count: 2 },
      { hour: 20, count: 2 },
    ])
    expect(peak?.hour).toBe(8)
  })

  it("devuelve null si no hay ninguna reproducción", () => {
    expect(findPeak([])).toBeNull()
    expect(findPeak([{ count: 0 }, { count: 0 }])).toBeNull()
  })
})

describe("formatHour", () => {
  it("usa formato de 12 horas", () => {
    expect(formatHour(0)).toBe("12am")
    expect(formatHour(9)).toBe("9am")
    expect(formatHour(12)).toBe("12pm")
    expect(formatHour(13)).toBe("1pm")
    expect(formatHour(23)).toBe("11pm")
  })
})

describe("resumen del historial", () => {
  const items = [
    play("a", { day: 5, hour: 9 }, { artists: ["x", "y"], durationMs: 200_000 }),
    play("b", { day: 5, hour: 10 }, { artists: ["y"], durationMs: 100_000 }),
    play("a", { day: 6, hour: 9 }, { artists: ["x", "y"], durationMs: 200_000 }),
  ]

  it("cuenta cada artista una sola vez", () => {
    expect(countUniqueArtists(items)).toBe(2)
    expect(countUniqueArtists([])).toBe(0)
  })

  it("suma las duraciones y las pasa a minutos redondeados", () => {
    expect(totalDurationMs(items)).toBe(500_000)
    expect(msToMinutes(500_000)).toBe(8)
    expect(msToMinutes(0)).toBe(0)
  })

  it("encuentra la canción más repetida", () => {
    expect(mostRepeatedTrack(items)).toEqual({ name: "Canción a", artist: "Artista x", count: 2 })
  })

  it("no destaca ninguna canción si no hay repeticiones", () => {
    expect(mostRepeatedTrack(items.slice(0, 2))).toBeNull()
    expect(mostRepeatedTrack([])).toBeNull()
  })
})
