import { withSpotifyToken } from "@/lib/api"
import { getRecentlyPlayed } from "@/lib/spotify"

export function GET() {
  return withSpotifyToken((token) => getRecentlyPlayed(token))
}
