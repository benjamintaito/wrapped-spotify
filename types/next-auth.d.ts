import "next-auth"

declare module "next-auth" {
  interface Session {
    /** Presente cuando no se pudo renovar el token de Spotify. */
    error?: string
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    accessToken?: string
    expiresAt?: number
    refreshToken?: string
    error?: string
  }
}
