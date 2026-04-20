/**
 * Extracts the Spotify Playlist ID from various URL formats.
 * Supported formats:
 * - https://open.spotify.com/playlist/PLAYLIST_ID
 * - spotify:playlist:PLAYLIST_ID
 */
export function extractSpotifyPlaylistId(url: string): string | null {
  if (!url) return null;
  
  // Regular expression to match Spotify playlist IDs
  const regex = /(?:spotify:playlist:|https:\/\/open\.spotify\.com\/playlist\/)([a-zA-Z0-9]{22})/i;
  const match = url.match(regex);
  
  return match ? match[1] : null;
}
