import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { loadEnvFiles } from './env.js';
import { hasSpotifyCredentials } from '../lib/spotify.js';
import spotifyHandler from '../api/spotify.js';
import openHandler from '../api/open.js';

loadEnvFiles();
process.env.LOCAL_DEV = 'true';

const PORT = Number(process.env.PORT) || 3000;

/**
 * Enhances Node's ServerResponse with Vercel-compatible .status() and .send() helpers.
 */
function enhanceResponse(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.send = (body) => {
    if (!res.headersSent) {
      res.end(body);
    }
    return res;
  };
  return res;
}

/**
 * Simple local preview page so you can inspect layouts immediately at http://localhost:3000
 */
function renderPreviewHtml(usingMock) {
  const badge = usingMock
    ? '<span class="pill warn">Modo Mock (sin credenciales .env)</span>'
    : '<span class="pill ok">Conectado a Spotify API</span>';

  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Spotify README Card — Preview Local</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #0d1117; color: #e6edf3; margin: 0; padding: 32px 20px; }
    .wrap { max-width: 960px; margin: 0 auto; }
    h1 { margin: 0 0 8px; font-size: 22px; }
    p { color: #8b949e; margin: 0 0 24px; }
    .pill { display: inline-block; font-size: 12px; font-weight: 600; padding: 4px 10px; border-radius: 999px; margin-bottom: 18px; }
    .pill.ok { background: rgba(29,185,84,0.18); color: #3fb950; }
    .pill.warn { background: rgba(210,153,34,0.18); color: #e3b341; }
    .grid { display: grid; gap: 24px; }
    .box { background: #161b22; border: 1px solid #30363d; border-radius: 12px; padding: 20px; }
    .box.light-bg { background: #f6f8fa; color: #1f2328; border-color: #d0d7de; }
    .label { font-size: 12px; font-family: ui-monospace, monospace; opacity: 0.8; margin-bottom: 12px; }
    a { display: inline-block; text-decoration: none; }
    img { max-width: 100%; height: auto; display: block; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>Spotify README Card — Preview Local</h1>
    ${badge}
    <p>Haz clic en cualquier tarjeta para probar <code>/api/open</code> (redirección 302 a Spotify).</p>
    <div class="grid">
      <div class="box">
        <div class="label">GET /api/spotify?layout=card&amp;theme=dark</div>
        <a href="/api/open" target="_blank" rel="noopener">
          <img src="/api/spotify?layout=card&theme=dark" alt="Card Dark" />
        </a>
      </div>
      <div class="box">
        <div class="label">GET /api/spotify?layout=terminal&amp;theme=dark</div>
        <a href="/api/open" target="_blank" rel="noopener">
          <img src="/api/spotify?layout=terminal&theme=dark" alt="Terminal Dark" />
        </a>
      </div>
      <div class="box light-bg">
        <div class="label">GET /api/spotify?layout=card&amp;theme=light&amp;lang=en</div>
        <a href="/api/open" target="_blank" rel="noopener">
          <img src="/api/spotify?layout=card&theme=light&lang=en" alt="Card Light EN" />
        </a>
      </div>
      <div class="box">
        <div class="label">GET /api/spotify?layout=terminal&amp;theme=transparent&amp;lang=en</div>
        <a href="/api/open" target="_blank" rel="noopener">
          <img src="/api/spotify?layout=terminal&theme=transparent&lang=en" alt="Terminal Transparent EN" />
        </a>
      </div>
      <div class="box">
        <div class="label">GET /api/spotify?layout=card&amp;mock=false (Fallback offline si no hay .env)</div>
        <img src="/api/spotify?layout=card&mock=false" alt="Card Offline Preview" />
      </div>
    </div>
  </div>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${PORT}`);
  req.query = Object.fromEntries(url.searchParams.entries());
  enhanceResponse(res);

  try {
    if (url.pathname === '/api/spotify') {
      await spotifyHandler(req, res);
      return;
    }

    if (url.pathname === '/api/open') {
      await openHandler(req, res);
      return;
    }

    if (url.pathname === '/') {
      const publicIndex = resolve(process.cwd(), 'public', 'index.html');
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      if (existsSync(publicIndex)) {
        res.status(200).send(readFileSync(publicIndex, 'utf8'));
      } else {
        res.status(200).send(renderPreviewHtml(!hasSpotifyCredentials()));
      }
      return;
    }

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.status(404).send('Not Found');
  } catch (error) {
    console.error('[dev] Unhandled error:', error);
    res.status(500).send('Internal Server Error');
  }
});

server.listen(PORT, '127.0.0.1', () => {
  const mode = hasSpotifyCredentials()
    ? 'Spotify API (real)'
    : 'Mock automático (sin .env)';
  console.log(`\n  Spotify README Card — Dev Server`);
  console.log(`  Mode:     ${mode}`);
  console.log(`  Preview:  http://127.0.0.1:${PORT}/`);
  console.log(`  SVG Card: http://127.0.0.1:${PORT}/api/spotify?layout=card`);
  console.log(`  Terminal: http://127.0.0.1:${PORT}/api/spotify?layout=terminal`);
  console.log(`  Redirect: http://127.0.0.1:${PORT}/api/open\n`);
});
