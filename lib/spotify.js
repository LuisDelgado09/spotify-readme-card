/**
 * Zero-dependency Spotify Web API client using native fetch (Node 18+).
 * Includes in-memory access_token caching for warm serverless invocations,
 * podcast episode support, recently-played fallback, and Base64 cover encoding.
 */

const TOKEN_ENDPOINT = 'https://accounts.spotify.com/api/token';
const CURRENTLY_PLAYING_ENDPOINT =
  'https://api.spotify.com/v1/me/player/currently-playing?additional_types=track,episode';
const RECENTLY_PLAYED_ENDPOINT =
  'https://api.spotify.com/v1/me/player/recently-played?limit=1';

const FALLBACK_SPOTIFY_URL = 'https://open.spotify.com';

// Module-level token cache (persists across warm invocations on Vercel)
let cachedAccessToken = null;
let tokenExpiresAt = 0;

/**
 * Checks whether valid (non-placeholder) Spotify credentials exist in env.
 * @returns {boolean}
 */
export function hasSpotifyCredentials() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } =
    process.env;

  const isSet = (val) =>
    Boolean(val && val.trim() && !val.startsWith('your_spotify_'));

  return (
    isSet(SPOTIFY_CLIENT_ID) &&
    isSet(SPOTIFY_CLIENT_SECRET) &&
    isSet(SPOTIFY_REFRESH_TOKEN)
  );
}

/**
 * Exchanges the refresh_token for a fresh access_token, reusing cached tokens while valid.
 * @returns {Promise<string>}
 */
async function getAccessToken() {
  const now = Date.now();
  if (cachedAccessToken && now < tokenExpiresAt) {
    return cachedAccessToken;
  }

  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;
  const refreshToken = process.env.SPOTIFY_REFRESH_TOKEN;

  const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString(
    'base64'
  );

  const response = await fetch(TOKEN_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basicAuth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(
      `Spotify token request failed (${response.status}): ${errorText}`
    );
  }

  const data = await response.json();
  cachedAccessToken = data.access_token;
  // Refresh 60s before actual expiration to avoid edge-of-expiry 401s
  const expiresInMs = Math.max(60, (data.expires_in || 3600) - 60) * 1000;
  tokenExpiresAt = now + expiresInMs;

  return cachedAccessToken;
}

/**
 * Selects the image closest to 300px width to keep Base64 payloads small and crisp.
 * @param {Array<{ url: string, width?: number, height?: number }>} images
 * @returns {string | null}
 */
function pickOptimalImage(images = []) {
  if (!Array.isArray(images) || images.length === 0) return null;

  const sorted = [...images].sort((a, b) => {
    const diffA = Math.abs((a.width || 300) - 300);
    const diffB = Math.abs((b.width || 300) - 300);
    return diffA - diffB;
  });

  return sorted[0]?.url || images[0]?.url || null;
}

/**
 * Downloads cover art and encodes it as a data URI (required for GitHub Camo proxy).
 * @param {string | null} imageUrl
 * @returns {Promise<string | null>}
 */
export async function fetchImageAsBase64(imageUrl) {
  if (!imageUrl) return null;

  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return null;

    const contentType = response.headers.get('content-type') || 'image/jpeg';
    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    return `data:${contentType};base64,${base64}`;
  } catch {
    return null;
  }
}

/**
 * Normalizes Spotify's currently-playing payload for both tracks and podcast episodes.
 * @param {any} data
 */
function normalizeCurrentlyPlaying(data) {
  if (!data || !data.item) return null;

  const isEpisode = data.currently_playing_type === 'episode';
  const item = data.item;

  if (isEpisode) {
    const coverUrl = pickOptimalImage(item.images || item.show?.images);
    return {
      isPlaying: Boolean(data.is_playing),
      type: 'episode',
      title: item.name || 'Unknown Episode',
      artist: item.show?.name || 'Spotify Podcast',
      album: item.show?.publisher || item.show?.name || '',
      coverUrl,
      coverBase64: null,
      songUrl: item.external_urls?.spotify || FALLBACK_SPOTIFY_URL,
      progressMs: data.progress_ms || 0,
      durationMs: item.duration_ms || 0,
    };
  }

  const coverUrl = pickOptimalImage(item.album?.images);
  return {
    isPlaying: Boolean(data.is_playing),
    type: 'track',
    title: item.name || 'Unknown Track',
    artist: (item.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
    album: item.album?.name || '',
    coverUrl,
    coverBase64: null,
    songUrl: item.external_urls?.spotify || FALLBACK_SPOTIFY_URL,
    progressMs: data.progress_ms || 0,
    durationMs: item.duration_ms || 0,
  };
}

/**
 * Normalizes Spotify's recently-played payload (fallback when nothing is currently active).
 * @param {any} data
 */
function normalizeRecentlyPlayed(data) {
  const track = data?.items?.[0]?.track;
  if (!track) return null;

  const coverUrl = pickOptimalImage(track.album?.images);
  return {
    isPlaying: false,
    type: 'track',
    title: track.name || 'Unknown Track',
    artist: (track.artists || []).map((a) => a.name).join(', ') || 'Unknown Artist',
    album: track.album?.name || '',
    coverUrl,
    coverBase64: null,
    songUrl: track.external_urls?.spotify || FALLBACK_SPOTIFY_URL,
    progressMs: 0,
    durationMs: track.duration_ms || 0,
  };
}

/**
 * Generates an inline SVG cover image for mock mode (works 100% offline).
 * @returns {string}
 */
function createMockCoverDataUri() {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1db954"/>
          <stop offset="55%" stop-color="#164e63"/>
          <stop offset="100%" stop-color="#0f172a"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" fill="url(#g)"/>
      <circle cx="60" cy="60" r="36" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
      <circle cx="60" cy="60" r="24" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5"/>
      <circle cx="60" cy="60" r="10" fill="#1db954"/>
      <circle cx="60" cy="60" r="3.5" fill="#0f172a"/>
    </svg>
  `.trim();

  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
}

/**
 * Returns realistic mock playback data for local previewing without credentials.
 */
export function getMockSpotifyData() {
  return {
    isPlaying: true,
    type: 'track',
    title: 'Instant Crush (feat. Julian Casablancas)',
    artist: 'Daft Punk, Julian Casablancas',
    album: 'Random Access Memories',
    coverUrl: null,
    coverBase64: createMockCoverDataUri(),
    songUrl: 'https://open.spotify.com/track/2cGxRwrMyEAp8dEbuZaVv6',
    progressMs: 142000,
    durationMs: 337560,
  };
}

/**
 * Fetches current playback (or recently played fallback) from Spotify.
 * @param {{ includeCover?: boolean, mock?: boolean }} options
 */
export async function getSpotifyData({ includeCover = true, mock = false } = {}) {
  if (mock) {
    return getMockSpotifyData();
  }

  if (!hasSpotifyCredentials()) {
    return null;
  }

  const accessToken = await getAccessToken();
  const headers = { Authorization: `Bearer ${accessToken}` };

  let track = null;

  // 1. Try currently-playing (supports tracks & podcast episodes)
  const currentRes = await fetch(CURRENTLY_PLAYING_ENDPOINT, { headers });
  if (currentRes.status === 200) {
    const currentData = await currentRes.json();
    track = normalizeCurrentlyPlaying(currentData);
  } else if (currentRes.status === 401) {
    // Invalidate token cache if Spotify rejected it
    cachedAccessToken = null;
    tokenExpiresAt = 0;
  }

  // 2. Fallback to recently-played when status is 204 or item is missing
  if (!track) {
    const recentRes = await fetch(RECENTLY_PLAYED_ENDPOINT, { headers });
    if (recentRes.status === 200) {
      const recentData = await recentRes.json();
      track = normalizeRecentlyPlayed(recentData);
    }
  }

  if (!track) {
    return null;
  }

  if (includeCover && track.coverUrl) {
    track.coverBase64 = await fetchImageAsBase64(track.coverUrl);
  }

  return track;
}
