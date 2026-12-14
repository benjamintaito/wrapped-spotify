"use client"

import { useEffect } from "react"

export default function DashboardError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="max-w-2xl mx-auto">
      <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-6">
        <h1 className="text-lg font-bold text-destructive mb-1">No se pudo cargar esta sección</h1>
        <p className="text-sm text-muted-foreground mb-4">
          Ocurrió un error inesperado. Puedes intentar de nuevo.
        </p>
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-opacity hover:opacity-90"
        >
          Reintentar
        </button>
      </div>
    </div>
  )
}
