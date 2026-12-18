import { getSpotifyData, hasSpotifyCredentials } from '../lib/spotify.js';
import { parseQueryParams } from '../lib/utils.js';
import { renderSpotifySvg } from '../templates/index.js';

/**
 * Vercel Serverless Function: GET /api/spotify
 * Returns a dynamic SVG card showing the currently playing (or recently played)
 * Spotify track or podcast episode.
 */
export default async function handler(req, res) {
  const options = parseQueryParams(req.query);

  // Auto-enable mock data in local dev when credentials aren't configured yet
  // (pass ?mock=false explicitly to preview the offline fallback state)
  const useMock =
    options.mock ||
    (process.env.LOCAL_DEV === 'true' &&
      !hasSpotifyCredentials() &&
      req.query?.mock !== 'false');

  let track = null;
  let hadError = false;

  try {
    track = await getSpotifyData({ includeCover: true, mock: useMock });
  } catch (error) {
    hadError = true;
    console.error('[api/spotify] Error fetching Spotify data:', error.message);
  }

  const svg = renderSpotifySvg(track, options);

  res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (useMock) {
    res.setHeader('Cache-Control', 'no-store');
  } else if (hadError || !track) {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=10');
  } else {
    // max-age=0 forces GitHub Camo to revalidate; s-maxage=30 shields Spotify via Vercel Edge
    res.setHeader(
      'Cache-Control',
      'public, max-age=0, s-maxage=30, stale-while-revalidate=60'
    );
  }

  res.status(200).send(svg);
}
