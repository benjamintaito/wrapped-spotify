import { describe, expect, it } from "vitest"
import { buildArtistRanks, getTrend } from "@/lib/evolution"

const artists = (...ids: string[]) => ids.map((id) => ({ id }))

describe("buildArtistRanks", () => {
  it("cruza los tres períodos en una fila por artista", () => {
    const rows = buildArtistRanks(artists("a", "b"), artists("b", "c"), artists("c", "a"))
    expect(rows).toEqual([
      { artist: { id: "a" }, shortRank: 1, mediumRank: null, longRank: 2 },
      { artist: { id: "b" }, shortRank: 2, mediumRank: 1, longRank: null },
      { artist: { id: "c" }, shortRank: null, mediumRank: 2, longRank: 1 },
    ])
  })

  it("no repite artistas que están en más de un período", () => {
    const rows = buildArtistRanks(artists("a"), artists("a"), artists("a"))
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ shortRank: 1, mediumRank: 1, longRank: 1 })
  })

  it("funciona cuando algún período viene vacío", () => {
    expect(buildArtistRanks([], [], [])).toEqual([])
    expect(buildArtistRanks([], artists("a"), [])).toEqual([
      { artist: { id: "a" }, shortRank: null, mediumRank: 1, longRank: null },
    ])
  })
})

describe("getTrend", () => {
  it("nuevo favorito: solo aparece en las últimas 4 semanas", () => {
    expect(getTrend({ shortRank: 2, mediumRank: null, longRank: null })).toBe("new")
  })

  it("subiendo: mejor posición en 4 semanas que en 6 meses", () => {
    expect(getTrend({ shortRank: 1, mediumRank: 3, longRank: 5 })).toBe("rising")
    expect(getTrend({ shortRank: 1, mediumRank: 3, longRank: null })).toBe("rising")
  })

  it("bajando: peor posición en 4 semanas que en 6 meses", () => {
    expect(getTrend({ shortRank: 4, mediumRank: 2, longRank: 1 })).toBe("falling")
  })

  it("constante: misma posición en 4 semanas y 6 meses", () => {
    expect(getTrend({ shortRank: 2, mediumRank: 2, longRank: 4 })).toBe("steady")
  })

  it("clásico: está en el período largo pero ya no en las últimas 4 semanas", () => {
    expect(getTrend({ shortRank: null, mediumRank: null, longRank: 1 })).toBe("classic")
    expect(getTrend({ shortRank: null, mediumRank: 3, longRank: 1 })).toBe("classic")
  })

  it("en rotación: el resto de las combinaciones", () => {
    expect(getTrend({ shortRank: null, mediumRank: 2, longRank: null })).toBe("rotating")
    expect(getTrend({ shortRank: 3, mediumRank: null, longRank: 1 })).toBe("rotating")
  })
})
