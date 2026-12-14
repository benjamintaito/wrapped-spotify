"use client"

import { useState } from "react"
import { TrackCard } from "@/components/TrackCard"
import { ErrorNotice } from "@/components/ErrorNotice"
import { RangeTabs } from "@/components/RangeTabs"
import { TracksSkeleton } from "@/components/TracksSkeleton"
import type { SpotifyTrack, TimeRange } from "@/lib/spotify"
import { useApi } from "@/lib/useApi"

export default function TopTracksPage() {
  const [range, setRange] = useState<TimeRange>("medium_term")
  const { data, error, loading } = useApi<SpotifyTrack[]>(
    `/api/spotify/top-tracks?time_range=${range}&limit=10`,
    "Error al cargar canciones"
  )
  const items = data ?? []

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-black mb-1">
          <span aria-hidden="true">🎵</span> Top Canciones
        </h1>
        <p className="text-muted-foreground text-sm">Las canciones que más escuchaste en cada período</p>
      </div>

      <RangeTabs value={range} onChange={setRange} />

      {error && <ErrorNotice message={error} />}

      {(loading || items.length > 0) && (
        <div className="bg-card border border-border rounded-xl divide-y divide-border" aria-busy={loading}>
          {loading ? (
            <TracksSkeleton count={10} />
          ) : (
            items.map((item, i) => <TrackCard key={`${item.id}-${i}`} track={item} rank={i + 1} />)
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
