import { describe, expect, it } from "vitest"
import { getMissingEnv } from "@/lib/env"

const complete = { AUTH_SECRET: "s", SPOTIFY_CLIENT_ID: "id", SPOTIFY_CLIENT_SECRET: "secret" }

describe("getMissingEnv", () => {
  it("no reporta nada cuando están todas las variables", () => {
    expect(getMissingEnv(complete)).toEqual([])
  })

  it("lista las que faltan o están vacías", () => {
    expect(getMissingEnv({})).toEqual(["AUTH_SECRET", "SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET"])
    expect(getMissingEnv({ ...complete, SPOTIFY_CLIENT_SECRET: "  " })).toEqual(["SPOTIFY_CLIENT_SECRET"])
  })

  it("acepta NEXTAUTH_SECRET en lugar de AUTH_SECRET", () => {
    expect(getMissingEnv({ ...complete, AUTH_SECRET: undefined, NEXTAUTH_SECRET: "s" })).toEqual([])
  })
})
