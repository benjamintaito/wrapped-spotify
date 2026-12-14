import { describe, expect, it, vi } from "vitest"
import {
  EXPIRY_MARGIN_MS,
  REFRESH_ERROR,
  TOKEN_ENDPOINT,
  type SpotifyToken,
  isTokenExpired,
  refreshAccessToken,
} from "@/lib/token"

const NOW = 1_800_000_000_000
const deps = (fetchFn: unknown) => ({
  clientId: "id",
  clientSecret: "secret",
  fetchFn: fetchFn as typeof fetch,
  now: () => NOW,
})
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } })

describe("isTokenExpired", () => {
  it("es válido mientras falte más que el margen de seguridad", () => {
    expect(isTokenExpired({ accessToken: "t", expiresAt: NOW + EXPIRY_MARGIN_MS + 1 }, NOW)).toBe(false)
  })

  it("vence dentro del margen de seguridad", () => {
    expect(isTokenExpired({ accessToken: "t", expiresAt: NOW + EXPIRY_MARGIN_MS }, NOW)).toBe(true)
    expect(isTokenExpired({ accessToken: "t", expiresAt: NOW - 1 }, NOW)).toBe(true)
  })

  it("trata como vencido un token incompleto", () => {
    expect(isTokenExpired({}, NOW)).toBe(true)
    expect(isTokenExpired({ accessToken: "t" }, NOW)).toBe(true)
    expect(isTokenExpired({ expiresAt: NOW + 3_600_000 }, NOW)).toBe(true)
  })
})

describe("refreshAccessToken", () => {
  const expired: SpotifyToken = { accessToken: "old", expiresAt: NOW - 1000, refreshToken: "r1", name: "Ana" }

  it("pide el token con grant refresh_token y credenciales Basic", async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => json({ access_token: "new", expires_in: 3600 }))
    await refreshAccessToken(expired, deps(fetchFn))

    expect(fetchFn).toHaveBeenCalledTimes(1)
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit]
    expect(url).toBe(TOKEN_ENDPOINT)
    expect(init.method).toBe("POST")
    expect((init.headers as Record<string, string>).Authorization).toBe(`Basic ${btoa("id:secret")}`)
    const body = init.body as URLSearchParams
    expect(body.get("grant_type")).toBe("refresh_token")
    expect(body.get("refresh_token")).toBe("r1")
  })

  it("actualiza el access token y su vencimiento, y conserva el resto", async () => {
    const token = await refreshAccessToken(
      expired,
      deps(async () => json({ access_token: "new", expires_in: 3600 }))
    )
    expect(token).toEqual({
      accessToken: "new",
      expiresAt: NOW + 3_600_000,
      refreshToken: "r1",
      name: "Ana",
      error: undefined,
    })
  })

  it("guarda el refresh token nuevo cuando Spotify lo rota", async () => {
    const token = await refreshAccessToken(
      expired,
      deps(async () => json({ access_token: "new", expires_in: 3600, refresh_token: "r2" }))
    )
    expect(token.refreshToken).toBe("r2")
  })

  it("limpia un error anterior cuando la renovación resulta", async () => {
    const token = await refreshAccessToken(
      { ...expired, error: REFRESH_ERROR },
      deps(async () => json({ access_token: "new", expires_in: 3600 }))
    )
    expect(token.error).toBeUndefined()
  })

  it("descarta el refresh token si Spotify lo rechaza", async () => {
    const token = await refreshAccessToken(
      expired,
      deps(async () => json({ error: "invalid_grant" }, 400))
    )
    expect(token.error).toBe(REFRESH_ERROR)
    expect(token.refreshToken).toBeUndefined()
  })

  it("conserva el refresh token ante un fallo transitorio", async () => {
    const serverError = await refreshAccessToken(expired, deps(async () => json({}, 503)))
    expect(serverError.error).toBe(REFRESH_ERROR)
    expect(serverError.refreshToken).toBe("r1")

    const networkError = await refreshAccessToken(
      expired,
      deps(async () => {
        throw new TypeError("fetch failed")
      })
    )
    expect(networkError.error).toBe(REFRESH_ERROR)
    expect(networkError.refreshToken).toBe("r1")
  })

  it("marca error si la respuesta no trae un token utilizable", async () => {
    const token = await refreshAccessToken(
      expired,
      deps(async () => new Response("<html>", { status: 200 }))
    )
    expect(token.error).toBe(REFRESH_ERROR)
    expect(token.accessToken).toBe("old")
  })

  it("no llama a Spotify si no hay refresh token o faltan las credenciales", async () => {
    const fetchFn = vi.fn()
    const noRefresh = await refreshAccessToken<SpotifyToken>({ accessToken: "old", expiresAt: 0 }, deps(fetchFn))
    const noCredentials = await refreshAccessToken(expired, {
      ...deps(fetchFn),
      clientId: undefined,
      clientSecret: undefined,
    })
    expect(noRefresh.error).toBe(REFRESH_ERROR)
    expect(noCredentials.error).toBe(REFRESH_ERROR)
    expect(fetchFn).not.toHaveBeenCalled()
  })
})
