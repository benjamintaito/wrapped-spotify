import Image from "next/image"
import { redirect } from "next/navigation"
import { ErrorNotice } from "@/components/ErrorNotice"
import { Badge } from "@/components/ui/badge"
import { getAccessToken } from "@/lib/auth"
import { describeSpotifyError } from "@/lib/errors"
import { buildArtistRanks, getTrend, type Trend } from "@/lib/evolution"
import { getTopArtists, type SpotifyArtist } from "@/lib/spotify"

const TREND_STYLES: Record<Trend, { label: string; color: string; emoji: string }> = {
  new: { label: "Nuevo favorito", color: "border-primary/50 text-primary", emoji: "⭐" },
  rising: { label: "Subiendo", color: "border-green-500/50 text-green-400", emoji: "📈" },
  falling: { label: "Bajando", color: "border-orange-500/50 text-orange-400", emoji: "📉" },
  steady: { label: "Constante", color: "border-zinc-500/50 text-zinc-400", emoji: "➡️" },
  classic: { label: "Clásico tuyo", color: "border-purple-500/50 text-purple-400", emoji: "👑" },
  rotating: { label: "En rotación", color: "border-blue-500/50 text-blue-400", emoji: "🔄" },
}

function RankBadge({ rank }: { rank: number | null }) {
  if (!rank) {
    return (
      <span className="text-xs text-muted-foreground">
        <span aria-hidden="true">—</span>
        <span className="sr-only">Fuera del top 5</span>
      </span>
    )
  }
  return (
    <span className={`text-sm font-black ${rank === 1 ? "text-primary" : "text-foreground"}`}>
      #{rank}
    </span>
  )
}

function ArtistAvatar({ artist, size }: { artist: SpotifyArtist; size: 28 | 32 }) {
  const box = size === 28 ? "h-7 w-7" : "h-8 w-8"
  const url = artist.images[0]?.url
  if (!url) return <div className={`${box} rounded-full bg-secondary shrink-0`} aria-hidden="true" />
  return (
    <div className={`relative ${box} rounded-full overflow-hidden shrink-0`}>
      <Image src={url} alt="" fill className="object-cover" sizes={`${size}px`} />
    </div>
  )
}

export default async function EvolutionPage() {
  const token = await getAccessToken()
  if (!token) redirect("/")

  const results = await Promise.allSettled([
    getTopArtists(token, "short_term", 5),
    getTopArtists(token, "medium_term", 5),
    getTopArtists(token, "long_term", 5),
  ])
  const [short, medium, long] = results.map((r) => (r.status === "fulfilled" ? r.value : []))
  const failure = results.find((r) => r.status === "rejected")
  const errorMessage = failure ? describeSpotifyError(failure.reason).message : null

  const ranked = buildArtistRanks(short, medium, long)

  const periods = [
    { key: "short", label: "4 semanas", artists: short },
    { key: "medium", label: "6 meses", artists: medium },
    { key: "long", label: "1 año", artists: long },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl md:text-3xl font-black mb-1">
          <span aria-hidden="true">📈</span> Evolución de Gustos
        </h1>
        <p className="text-muted-foreground text-sm">
          Cómo han cambiado tus top 5 artistas a lo largo del tiempo
        </p>
      </div>

      {errorMessage && <ErrorNotice message={errorMessage} />}

      <div className="grid grid-cols-3 gap-3">
        {periods.map((p) => (
          <div key={p.key} className="bg-card border border-border rounded-xl p-3 md:p-4">
            <h2 className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-3">
              {p.label}
            </h2>
            {p.artists.length === 0 ? (
              <p className="text-xs text-muted-foreground">Sin datos</p>
            ) : (
              <ol className="space-y-2">
                {p.artists.map((a, i) => (
                  <li key={a.id} className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground w-4 shrink-0">#{i + 1}</span>
                    <ArtistAvatar artist={a} size={28} />
                    <span className="text-xs font-medium truncate">{a.name}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        ))}
      </div>

      <div>
        <h2 className="text-lg font-bold mb-3">Análisis de tendencias</h2>
        {ranked.length === 0 ? (
          <p className="text-center text-muted-foreground text-sm py-8">
            Sin datos todavía. Escucha más música en Spotify primero.
          </p>
        ) : (
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <table className="w-full text-left">
              <thead className="text-xs font-bold text-muted-foreground uppercase tracking-wider border-b border-border bg-secondary/30">
                <tr>
                  <th scope="col" className="px-4 py-3 font-bold">Artista</th>
                  <th scope="col" className="px-2 py-3 text-center font-bold whitespace-nowrap">4 sem</th>
                  <th scope="col" className="px-2 py-3 text-center font-bold whitespace-nowrap">6 mes</th>
                  <th scope="col" className="px-2 py-3 text-center font-bold whitespace-nowrap">1 año</th>
                  <th scope="col" className="px-2 py-3 text-center font-bold whitespace-nowrap">Estado</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((r) => {
                  const trend = TREND_STYLES[getTrend(r)]
                  return (
                    <tr
                      key={r.artist.id}
                      className="border-b border-border last:border-0 hover:bg-secondary/20 transition-colors"
                    >
                      <th scope="row" className="px-4 py-3 font-normal max-w-0 w-full">
                        <div className="flex items-center gap-2 min-w-0">
                          <ArtistAvatar artist={r.artist} size={32} />
                          <span className="text-sm font-medium truncate">{r.artist.name}</span>
                        </div>
                      </th>
                      <td className="px-2 py-3 text-center"><RankBadge rank={r.shortRank} /></td>
                      <td className="px-2 py-3 text-center"><RankBadge rank={r.mediumRank} /></td>
                      <td className="px-2 py-3 text-center"><RankBadge rank={r.longRank} /></td>
                      <td className="px-2 py-3 text-center">
                        <Badge variant="outline" className={`text-xs ${trend.color} whitespace-nowrap`}>
                          <span aria-hidden="true">{trend.emoji}</span>
                          <span className="sr-only md:not-sr-only md:ml-1 md:whitespace-nowrap">{trend.label}</span>
                        </Badge>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
