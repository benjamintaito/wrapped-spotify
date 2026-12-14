import { redirect } from "next/navigation"
import { DashboardNav } from "@/components/DashboardNav"
import { SpotifyLogo } from "@/components/SpotifyLogo"
import { getServerSession, signOut } from "@/lib/auth"

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession()
  if (!session || session.error) redirect("/")

  return (
    <div className="flex min-h-screen">
      <DashboardNav userName={session.user?.name} />
      <main className="flex-1 overflow-auto pb-20 lg:pb-0">
        {/* Encabezado en móvil */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-border bg-card sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-full bg-primary flex items-center justify-center">
              <SpotifyLogo className="h-4 w-4 fill-primary-foreground" />
            </div>
            <span className="font-bold text-sm">Wrapped</span>
          </div>
          <form
            action={async () => {
              "use server"
              await signOut({ redirectTo: "/" })
            }}
          >
            <button type="submit" className="text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1">
              Salir
            </button>
          </form>
        </header>
        <div className="p-4 md:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  )
}
