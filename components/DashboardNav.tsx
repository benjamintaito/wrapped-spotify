"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { signOut } from "next-auth/react"
import { SpotifyLogo } from "@/components/SpotifyLogo"

const NAV_ITEMS = [
  { href: "/dashboard", label: "Inicio", emoji: "🏠" },
  { href: "/dashboard/top-tracks", label: "Canciones", emoji: "🎵" },
  { href: "/dashboard/top-artists", label: "Artistas", emoji: "🎤" },
  { href: "/dashboard/genres", label: "Géneros", emoji: "🎸" },
  { href: "/dashboard/evolution", label: "Evolución", emoji: "📈" },
  { href: "/dashboard/history", label: "Historial", emoji: "🕐" },
]

export function DashboardNav({ userName }: { userName?: string | null }) {
  const pathname = usePathname()

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 min-h-screen bg-card border-r border-border shrink-0">
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center">
              <SpotifyLogo className="h-4 w-4 fill-primary-foreground" />
            </div>
            <span className="font-bold text-sm">Wrapped</span>
          </div>
          {userName && (
            <p className="text-xs text-muted-foreground mt-2 truncate">{userName}</p>
          )}
        </div>

        <nav className="flex-1 p-3" aria-label="Secciones">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors mb-1",
                pathname === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary"
              )}
            >
              <span aria-hidden="true">{item.emoji}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="p-3 border-t border-border">
          <button
            type="button"
            onClick={() => signOut({ redirectTo: "/" })}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <span aria-hidden="true">🚪</span>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Secciones"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border flex justify-around py-2 px-1"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            aria-current={pathname === item.href ? "page" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-xs transition-colors",
              pathname === item.href
                ? "text-primary"
                : "text-muted-foreground"
            )}
          >
            <span className="text-lg leading-none" aria-hidden="true">
              {item.emoji}
            </span>
            {/* En pantallas angostas se ve solo el ícono, pero el nombre sigue disponible para lectores de pantalla. */}
            <span className="sr-only sm:not-sr-only">{item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  )
}
