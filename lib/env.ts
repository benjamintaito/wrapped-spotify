const REQUIRED = ["AUTH_SECRET", "SPOTIFY_CLIENT_ID", "SPOTIFY_CLIENT_SECRET"] as const

type Env = Record<string, string | undefined>

/** Nombres de las variables de entorno obligatorias que faltan o están vacías. */
export function getMissingEnv(env: Env = process.env): string[] {
  return REQUIRED.filter((name) => {
    // Auth.js también acepta el nombre antiguo del secreto.
    if (name === "AUTH_SECRET" && env.NEXTAUTH_SECRET?.trim()) return false
    return !env[name]?.trim()
  })
}
