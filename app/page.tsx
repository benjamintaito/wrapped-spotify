import { redirect } from "next/navigation"
import { connection } from "next/server"
import { SpotifyLogo } from "@/components/SpotifyLogo"
import { auth, signIn } from "@/lib/auth"
import { getMissingEnv } from "@/lib/env"

export default async function HomePage() {
  // Las variables de entorno se revisan en cada request, no al compilar.
  await connection()
  const missingEnv = getMissingEnv()
  const session = missingEnv.length === 0 ? await auth() : null
  // Si falló la renovación del token, la persona se queda aquí para volver a conectar.
  if (session && !session.error) redirect("/dashboard")

  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden px-6">
      {/* Manchas de color del fondo */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-32 right-0 h-[500px] w-[500px] rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute -bottom-32 -left-32 h-[500px] w-[500px] rounded-full bg-purple-600/15 blur-[120px]" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[600px] w-[600px] rounded-full bg-emerald-500/5 blur-[100px]" />
      </div>

      <div className="relative z-10 flex flex-col items-center text-center max-w-2xl">
        <div className="mb-8 flex h-20 w-20 items-center justify-center rounded-full bg-primary shadow-[0_0_60px_oklch(0.72_0.19_152/0.4)]">
          <SpotifyLogo className="h-10 w-10 fill-primary-foreground" />
        </div>

        <h1 className="text-6xl md:text-8xl font-black tracking-tight bg-gradient-to-br from-primary via-emerald-400 to-green-300 bg-clip-text text-transparent mb-4">
          Wrapped
        </h1>
        <p className="text-2xl md:text-3xl font-bold text-foreground mb-6">
          Tu año en música
        </p>
        <p className="text-muted-foreground text-base md:text-lg leading-relaxed mb-10 max-w-md">
          Descubre tus canciones, artistas y géneros favoritos. Analiza cómo han
          evolucionado tus gustos a lo largo del tiempo.
        </p>

        {session?.error && (
          <p role="alert" className="mb-6 text-sm text-destructive">
            Tu sesión de Spotify expiró. Vuelve a conectar tu cuenta.
          </p>
        )}

        {missingEnv.length > 0 ? (
          <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
            Falta configurar el servidor. Variables de entorno sin definir:{" "}
            <code className="font-mono">{missingEnv.join(", ")}</code>
          </div>
        ) : (
          <form
            action={async () => {
              "use server"
              await signIn("spotify", { redirectTo: "/dashboard" })
            }}
          >
            <button
              type="submit"
              className="group flex items-center gap-3 rounded-full bg-primary px-8 py-4 text-primary-foreground font-bold text-lg transition-all hover:scale-105 hover:shadow-[0_0_40px_oklch(0.72_0.19_152/0.5)] active:scale-95"
            >
              <SpotifyLogo className="h-6 w-6 fill-current" />
              Conectar con Spotify
            </button>
          </form>
        )}

        <p className="mt-6 text-xs text-muted-foreground">
          Requiere cuenta de Spotify · Sin almacenamiento de datos
        </p>
      </div>
    </main>
  )
}
