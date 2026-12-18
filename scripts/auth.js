import http from 'node:http';
import crypto from 'node:crypto';
import { loadEnvFiles } from './env.js';

loadEnvFiles();

const CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const PORT = 8888;
const REDIRECT_URI = `http://127.0.0.1:${PORT}/callback`;
const SCOPES = 'user-read-currently-playing user-read-recently-played';

if (
  !CLIENT_ID ||
  !CLIENT_SECRET ||
  CLIENT_ID.startsWith('your_spotify_') ||
  CLIENT_SECRET.startsWith('your_spotify_')
) {
  console.error('\n❌ Faltan SPOTIFY_CLIENT_ID o SPOTIFY_CLIENT_SECRET en tu archivo .env');
  console.error('   1. Copia .env.example a .env');
  console.error('   2. Crea una app en https://developer.spotify.com/dashboard');
  console.error(`   3. Agrega esta Redirect URI en la app: ${REDIRECT_URI}`);
  console.error('   4. Vuelve a ejecutar: npm run auth\n');
  process.exit(1);
}

const state = crypto.randomBytes(16).toString('hex');

const authUrl = new URL('https://accounts.spotify.com/authorize');
authUrl.searchParams.set('response_type', 'code');
authUrl.searchParams.set('client_id', CLIENT_ID);
authUrl.searchParams.set('scope', SCOPES);
authUrl.searchParams.set('redirect_uri', REDIRECT_URI);
authUrl.searchParams.set('state', state);

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`);
  if (url.pathname !== '/callback') {
    res.writeHead(404);
    res.end('Not found');
    return;
  }

  const returnedState = url.searchParams.get('state');
  const code = url.searchParams.get('code');
  const error = url.searchParams.get('error');

  if (!code && !error) {
    res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>Abre primero la URL de autorización de Spotify en tu navegador.</h2>');
    return;
  }

  if (error || returnedState !== state) {
    res.writeHead(400, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>Error en la autorización de Spotify. Revisa la terminal.</h2>');
    console.error('\n❌ Autorización cancelada o inválida:', error || 'state mismatch');
    server.close(() => process.exit(1));
    return;
  }

  try {
    const basicAuth = Buffer.from(`${CLIENT_ID}:${CLIENT_SECRET}`).toString('base64');
    const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${basicAuth}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: REDIRECT_URI,
      }),
    });

    const data = await tokenRes.json();
    if (!tokenRes.ok || !data.refresh_token) {
      throw new Error(JSON.stringify(data));
    }

    console.log('\n✅ ¡Listo! Copia esta línea en tu archivo .env y en Vercel:\n');
    console.log(`SPOTIFY_REFRESH_TOKEN=${data.refresh_token}\n`);

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(
      '<h2>✅ Refresh Token generado</h2><p>Ya puedes cerrar esta pestaña y revisar tu terminal.</p>'
    );
    server.close(() => process.exit(0));
  } catch (err) {
    console.error('\n❌ Error al intercambiar el código por refresh_token:', err.message);
    res.writeHead(500, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<h2>Error intercambiando el token. Revisa la terminal.</h2>');
    server.close(() => process.exit(1));
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log('\n🎵 Spotify OAuth Helper');
  console.log(`   Asegúrate de tener esta Redirect URI en Spotify Dashboard:`);
  console.log(`   ${REDIRECT_URI}\n`);
  console.log('   Abre esta URL en tu navegador para autorizar:\n');
  console.log(`   ${authUrl.toString()}\n`);
});
