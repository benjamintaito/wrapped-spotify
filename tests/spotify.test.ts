import { describe, expect, it } from "vitest"
import { normalizeArtist, parseLimit, parseRetryAfter, parseTimeRange } from "@/lib/spotify"

describe("parseTimeRange", () => {
  it("acepta los tres períodos de Spotify", () => {
    expect(parseTimeRange("short_term")).toBe("short_term")
    expect(parseTimeRange("medium_term")).toBe("medium_term")
    expect(parseTimeRange("long_term")).toBe("long_term")
  })

  it("usa medium_term cuando falta o no es válido", () => {
    expect(parseTimeRange(null)).toBe("medium_term")
    expect(parseTimeRange("")).toBe("medium_term")
    expect(parseTimeRange("forever")).toBe("medium_term")
    expect(parseTimeRange("short_term&limit=50")).toBe("medium_term")
  })
})

describe("parseLimit", () => {
  it("devuelve el número cuando está dentro del rango", () => {
    expect(parseLimit("20")).toBe(20)
  })

  it("usa el valor por defecto si falta, está vacío o no es un entero", () => {
    expect(parseLimit(null)).toBe(10)
    expect(parseLimit("")).toBe(10)
    expect(parseLimit("  ")).toBe(10)
    expect(parseLimit("abc")).toBe(10)
    expect(parseLimit("7.5")).toBe(10)
    expect(parseLimit(null, 25)).toBe(25)
  })

  it("acota al rango que acepta Spotify (1 a 50)", () => {
    expect(parseLimit("0")).toBe(1)
    expect(parseLimit("-3")).toBe(1)
    expect(parseLimit("500")).toBe(50)
  })
})

describe("parseRetryAfter", () => {
  it("lee los segundos del encabezado", () => {
    expect(parseRetryAfter("30")).toBe(30)
    expect(parseRetryAfter("1.2")).toBe(2)
  })

  it("ignora valores ausentes o que no son un número", () => {
    expect(parseRetryAfter(null)).toBeUndefined()
    expect(parseRetryAfter("pronto")).toBeUndefined()
    expect(parseRetryAfter("-5")).toBeUndefined()
  })
})

describe("normalizeArtist", () => {
  const base = { id: "a1", name: "Artista", external_urls: { spotify: "https://open.spotify.com/artist/a1" } }

  it("deja arreglos vacíos cuando Spotify omite géneros o imágenes", () => {
    const artist = normalizeArtist(base)
    expect(artist.genres).toEqual([])
    expect(artist.images).toEqual([])
    expect(artist.followers).toBeUndefined()
  })

  it("conserva los campos que sí vienen", () => {
    const artist = normalizeArtist({
      ...base,
      genres: ["indie"],
      images: [{ url: "https://i.scdn.co/image/x", width: 64, height: 64 }],
      followers: { total: 1200 },
    })
    expect(artist.genres).toEqual(["indie"])
    expect(artist.images).toHaveLength(1)
    expect(artist.followers?.total).toBe(1200)
  })
})
