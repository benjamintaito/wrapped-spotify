import type { NextRequest } from "next/server"
import { withSpotifyToken } from "@/lib/api"
import { getTopArtists, parseLimit, parseTimeRange } from "@/lib/spotify"

export function GET(req: NextRequest) {
  const range = parseTimeRange(req.nextUrl.searchParams.get("time_range"))
  const limit = parseLimit(req.nextUrl.searchParams.get("limit"))
  return withSpotifyToken((token) => getTopArtists(token, range, limit))
}
