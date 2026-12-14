import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"

// Corre antes de cada página: renueva el token de Spotify si venció (y guarda
// la cookie actualizada) y saca del dashboard a quien no tiene sesión válida.
export default auth((req) => {
  const isLoggedIn = !!req.auth && !req.auth.error
  const isDashboard = req.nextUrl.pathname.startsWith("/dashboard")

  if (isDashboard && !isLoggedIn) {
    return NextResponse.redirect(new URL("/", req.url))
  }
})

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|icon.svg).*)"],
}
