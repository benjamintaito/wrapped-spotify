import { describe, expect, it } from "vitest"
import { describeSpotifyError } from "@/lib/errors"
import { SpotifyApiError } from "@/lib/spotify"

describe("describeSpotifyError", () => {
  it("un 401 de Spotify sigue siendo 401 para que la interfaz pida reconectar", () => {
    expect(describeSpotifyError(new SpotifyApiError(401)).status).toBe(401)
  })

  it("un 403 explica el límite del modo desarrollo", () => {
    const { status, message } = describeSpotifyError(new SpotifyApiError(403))
    expect(status).toBe(403)
    expect(message).toContain("modo desarrollo")
  })

  it("un 429 conserva el tiempo de espera indicado por Spotify", () => {
    const withWait = describeSpotifyError(new SpotifyApiError(429, 12))
    expect(withWait).toMatchObject({ status: 429, retryAfter: 12 })
    expect(withWait.message).toContain("12 s")

    const withoutWait = describeSpotifyError(new SpotifyApiError(429))
    expect(withoutWait.status).toBe(429)
    expect(withoutWait.retryAfter).toBeUndefined()
  })

  it("otros errores de Spotify se reportan como 502", () => {
    const { status, message } = describeSpotifyError(new SpotifyApiError(500))
    expect(status).toBe(502)
    expect(message).toContain("500")
  })

  it("un error que no viene de Spotify no filtra detalles internos", () => {
    const { status, message } = describeSpotifyError(new Error("ECONNRESET 10.0.0.3:443"))
    expect(status).toBe(502)
    expect(message).not.toContain("ECONNRESET")
  })
})
