"use client"

import { useState } from "react"
import { ErrorNotice } from "@/components/ErrorNotice"
import { GenreBar } from "@/components/GenreBar"
import { RangeTabs } from "@/components/RangeTabs"
import { Skeleton } from "@/components/ui/skeleton"
import type { SpotifyArtist, TimeRange } from "@/lib/spotify"
import { computeTopGenres } from "@/lib/stats"
import { useApi } from "@/lib/useApi"

export default function GenresPage() {
  const [range, setRange] = useState<TimeRange>("medium_term")
  const { data, error, loading } = useApi<SpotifyArtist[]>(
    `/api/spotify/top-artists?time_range=${range}&limit=20`,
    "Error al cargar géneros"
  )
  const genres = data ? computeTopGenres(data).slice(0, 15) : []
  const max = genres[0]?.count ?? 1

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black mb-1">
          <span aria-hidden="true">🎸</span> Top Géneros
        </h1>
        <p className="text-muted-foreground text-sm">
          Derivado de los géneros de tus 20 artistas más escuchados
        </p>
      </div>

      <RangeTabs value={range} onChange={setRange} />

      {error && <ErrorNotice message={error} />}

      {(loading || genres.length > 0) && (
        <div className="bg-card border border-border rounded-xl p-4 md:p-6 space-y-4" aria-busy={loading}>
          {loading
            ? Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4" />
                  <div className="flex-1 space-y-1">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-2.5 rounded-full" />
                  </div>
                </div>
              ))
            : genres.map((g, i) => (
                <GenreBar key={g.genre} genre={g.genre} count={g.count} max={max} rank={i + 1} />
              ))}
        </div>
      )}

      {!loading && genres.length === 0 && !error && (
        <p className="text-center text-muted-foreground text-sm py-8">
          {data && data.length > 0
            ? "Spotify no entregó géneros para tus artistas en este período."
            : "Sin datos para este período. Escucha más música en Spotify primero."}
        </p>
      )}
    </div>
  )
}
