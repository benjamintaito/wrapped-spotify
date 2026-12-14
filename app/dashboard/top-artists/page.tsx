"use client"

import { useState } from "react"
import { ArtistCard } from "@/components/ArtistCard"
import { ErrorNotice } from "@/components/ErrorNotice"
import { RangeTabs } from "@/components/RangeTabs"
import { ArtistsSkeleton } from "@/components/TracksSkeleton"
import type { SpotifyArtist, TimeRange } from "@/lib/spotify"
import { useApi } from "@/lib/useApi"

export default function TopArtistsPage() {
  const [range, setRange] = useState<TimeRange>("medium_term")
  const { data, error, loading } = useApi<SpotifyArtist[]>(
    `/api/spotify/top-artists?time_range=${range}&limit=10`,
    "Error al cargar artistas"
  )
  const items = data ?? []

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black mb-1">
          <span aria-hidden="true">🎤</span> Top Artistas
        </h1>
        <p className="text-muted-foreground text-sm">Los artistas que dominaron tu reproductor</p>
      </div>

      <RangeTabs value={range} onChange={setRange} />

      {error && <ErrorNotice message={error} />}

      {(loading || items.length > 0) && (
        <div className="bg-card border border-border rounded-xl divide-y divide-border" aria-busy={loading}>
          {loading ? (
            <ArtistsSkeleton count={10} />
          ) : (
            items.map((item, i) => <ArtistCard key={item.id} artist={item} rank={i + 1} />)
          )}
        </div>
      )}

      {!loading && items.length === 0 && !error && (
        <p className="text-center text-muted-foreground text-sm py-8">
          Sin datos para este período. Escucha más música en Spotify primero.
        </p>
      )}
    </div>
  )
}
