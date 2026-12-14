"use client"

import { useEffect, useState } from "react"

interface FetchState<T> {
  url: string
  data?: T
  error?: string
}

/**
 * Pide JSON a una ruta interna y vuelve a pedirlo cuando cambia la URL.
 * Las respuestas de peticiones anteriores se descartan, así un cambio rápido
 * de pestaña nunca muestra los datos de otro período.
 */
export function useApi<T>(url: string, fallbackError: string) {
  const [state, setState] = useState<FetchState<T> | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        // Las rutas internas responden `{ error }` cuando algo falla.
        const body: unknown = await res.json().catch(() => null)
        if (res.ok && Array.isArray(body)) {
          setState({ url, data: body as T })
          return
        }
        const message =
          body && typeof body === "object" && "error" in body && typeof body.error === "string"
            ? body.error
            : fallbackError
        setState({ url, error: message })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setState({ url, error: error instanceof TypeError ? "Error de red. Revisa tu conexión." : fallbackError })
      })
    return () => controller.abort()
  }, [url, fallbackError])

  const current = state?.url === url ? state : null
  return {
    data: current?.data,
    error: current?.error ?? null,
    loading: current === null,
  }
}
