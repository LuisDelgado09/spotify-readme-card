import { getSpotifyData, hasSpotifyCredentials } from '../lib/spotify.js';

const FALLBACK_URL = 'https://open.spotify.com';

/**
 * Vercel Serverless Function: GET /api/open
 * Redirects (302) directly to the currently playing or last played Spotify track/episode.
 */
export default async function handler(req, res) {
  const useMock =
    req.query?.mock === 'true' ||
    (process.env.LOCAL_DEV === 'true' &&
      !hasSpotifyCredentials() &&
      req.query?.mock !== 'false');

  let targetUrl = FALLBACK_URL;

  try {
    const track = await getSpotifyData({ includeCover: false, mock: useMock });
    if (track?.songUrl) {
      targetUrl = track.songUrl;
    }
  } catch (error) {
    console.error('[api/open] Error fetching Spotify URL:', error.message);
  }

  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Location', targetUrl);
  res.status(302).end();
}
