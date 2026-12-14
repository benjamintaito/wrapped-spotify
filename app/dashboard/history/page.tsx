"use client"

import { ErrorNotice } from "@/components/ErrorNotice"
import { StatCard } from "@/components/StatCard"
import { Skeleton } from "@/components/ui/skeleton"
import type { SpotifyRecentlyPlayed } from "@/lib/spotify"
import {
  countUniqueArtists,
  findPeak,
  formatHour,
  groupByDay,
  groupByHour,
  mostRepeatedTrack,
  msToMinutes,
  totalDurationMs,
} from "@/lib/stats"
import { useApi } from "@/lib/useApi"

const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"]
const DAY_NAMES = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"]

const GRADIENT_COLORS = [
  "from-primary to-emerald-400",
  "from-purple-500 to-pink-500",
  "from-blue-500 to-cyan-400",
]

const songs = (count: number) => `${count} ${count === 1 ? "canción" : "canciones"}`

export default function HistoryPage() {
  const { data, error, loading } = useApi<SpotifyRecentlyPlayed[]>(
    "/api/spotify/recently-played",
    "Error al cargar historial"
  )

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-6" aria-busy="true" aria-label="Cargando historial">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-64" />
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-32 rounded-xl" />
      </div>
    )
  }

  const items = data ?? []
  const header = (
    <div>
      <h1 className="text-2xl md:text-3xl font-black mb-1">
        <span aria-hidden="true">🕐</span> Historial Reciente
      </h1>
      <p className="text-muted-foreground text-sm">
        Basado en tus últimas 50 canciones escuchadas, en tu hora local
      </p>
    </div>
  )

  if (error || items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        {header}
        {error ? (
          <ErrorNotice message={error} />
        ) : (
          <p className="text-center text-muted-foreground text-sm py-8">
            Spotify no tiene reproducciones recientes para tu cuenta. Escucha algo y vuelve.
          </p>
        )}
      </div>
    )
  }

  const byHour = groupByHour(items)
  const byDay = groupByDay(items)
  const peakHour = findPeak(byHour)
  const peakDay = findPeak(byDay)
  const maxHour = peakHour?.count ?? 1
  const maxDay = peakDay?.count ?? 1
  const topTrack = mostRepeatedTrack(items)

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {header}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="⏱ Minutos" value={msToMinutes(totalDurationMs(items))} sub="estimado total" accent />
        <StatCard label="🎤 Artistas únicos" value={countUniqueArtists(items)} />
        <StatCard
          label="⏰ Hora pico"
          value={peakHour ? formatHour(peakHour.hour) : "—"}
          sub={peakHour ? songs(peakHour.count) : undefined}
        />
        <StatCard
          label="📅 Día pico"
          value={peakDay ? DAYS[peakDay.day] : "—"}
          sub={peakDay ? songs(peakDay.count) : undefined}
        />
      </div>

      {topTrack && (
        <div className="bg-gradient-to-br from-primary/10 to-card border border-primary/20 rounded-xl p-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
            <span aria-hidden="true">🔥</span> Más repetida
          </p>
          <p className="font-bold">{topTrack.name}</p>
          <p className="text-sm text-muted-foreground">{topTrack.artist} · {topTrack.count}x</p>
        </div>
      )}

      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <h2 className="font-bold mb-4">Actividad por hora del día</h2>
        <ul className="flex items-end gap-0.5 h-24">
          {byHour.map((h) => (
            <li key={h.hour} className="flex-1 flex flex-col justify-end h-full">
              <div
                className="w-full rounded-t bg-gradient-to-t from-primary to-emerald-400 transition-all"
                style={{ height: `${Math.max((h.count / maxHour) * 80, h.count > 0 ? 4 : 0)}px` }}
                title={`${formatHour(h.hour)}: ${songs(h.count)}`}
              />
              <span className="sr-only">{`${formatHour(h.hour)}: ${songs(h.count)}`}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between mt-2 text-xs text-muted-foreground" aria-hidden="true">
          <span>12am</span>
          <span>6am</span>
          <span>12pm</span>
          <span>6pm</span>
          <span>11pm</span>
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl p-4 md:p-6">
        <h2 className="font-bold mb-4">Actividad por día de la semana</h2>
        <ul className="space-y-2">
          {byDay.map((d, i) => (
            <li key={d.day} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-7 shrink-0">
                <span aria-hidden="true">{DAYS[d.day]}</span>
                <span className="sr-only">{DAY_NAMES[d.day]}</span>
              </span>
              <div className="flex-1 h-3 bg-secondary rounded-full overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${GRADIENT_COLORS[i % GRADIENT_COLORS.length]} transition-all`}
                  style={{ width: `${(d.count / maxDay) * 100}%` }}
                />
              </div>
              <span className="text-xs text-muted-foreground w-4 text-right">{d.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
