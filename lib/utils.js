/**
 * Utility helpers for XML escaping, formatting, query validation, i18n, and theming.
 */

const VALID_LAYOUTS = new Set(['card', 'terminal']);
const VALID_THEMES = new Set(['dark', 'light', 'transparent']);
const VALID_LANGS = new Set(['es', 'en']);

/**
 * Escapes special XML characters so user/Spotify strings never break the SVG document.
 * @param {string} value
 * @returns {string}
 */
export function escapeXml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Formats milliseconds into m:ss or h:mm:ss (for long podcast episodes).
 * @param {number} ms
 * @returns {string}
 */
export function formatTime(ms = 0) {
  const safeMs = Number.isFinite(ms) && ms > 0 ? ms : 0;
  const totalSeconds = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const paddedSeconds = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const paddedMinutes = String(minutes).padStart(2, '0');
    return `${hours}:${paddedMinutes}:${paddedSeconds}`;
  }

  return `${minutes}:${paddedSeconds}`;
}

/**
 * Truncates text cleanly with an ellipsis using approximate visual width
 * (wide characters like W/M count slightly more than narrow ones like i/l).
 * Always pair with an SVG <clipPath> as a hard safety net.
 * @param {string} text
 * @param {number} maxUnits
 * @returns {string}
 */
export function truncateText(text = '', maxUnits = 32) {
  const clean = String(text).trim();
  if (!clean) return '';

  let width = 0;
  let result = '';

  for (const char of clean) {
    let charWidth = 1;
    if (/[WM@#%&]/.test(char)) charWidth = 1.35;
    else if (/[A-Z]/.test(char)) charWidth = 1.12;
    else if (/[ilI1.,:;'`!|\s]/.test(char)) charWidth = 0.55;

    if (width + charWidth > maxUnits) {
      return `${result.trimEnd()}…`;
    }
    width += charWidth;
    result += char;
  }

  return result;
}

/**
 * Parses boolean-like query parameters.
 * @param {unknown} value
 * @returns {boolean}
 */
function parseBoolean(value) {
  return value === 'true' || value === '1' || value === true;
}

/**
 * Validates and normalizes incoming request query parameters.
 * @param {Record<string, string | string[] | undefined>} query
 */
export function parseQueryParams(query = {}) {
  const first = (v) => (Array.isArray(v) ? v[0] : v);

  const rawLayout = String(first(query.layout) || 'card').toLowerCase();
  const rawTheme = String(first(query.theme) || 'dark').toLowerCase();
  const rawLang = String(first(query.lang) || 'es').toLowerCase();
  const rawRadius = Number.parseInt(String(first(query.radius) ?? '12'), 10);

  const radius = Number.isNaN(rawRadius)
    ? 12
    : Math.max(0, Math.min(32, rawRadius));

  return {
    layout: VALID_LAYOUTS.has(rawLayout) ? rawLayout : 'card',
    theme: VALID_THEMES.has(rawTheme) ? rawTheme : 'dark',
    lang: VALID_LANGS.has(rawLang) ? rawLang : 'es',
    radius,
    hideStatus: parseBoolean(first(query.hide_status)),
    hideProgress: parseBoolean(first(query.hide_progress)),
    mock: parseBoolean(first(query.mock)),
  };
}

/**
 * Returns localized UI labels.
 * @param {'es' | 'en'} lang
 */
export function getTranslations(lang = 'es') {
  const dict = {
    es: {
      nowPlaying: 'Escuchando ahora',
      recentlyPlayed: 'Última reproducida',
      offlineTitle: 'Sin reproducción reciente',
      offlineSubtitle: 'Conecta Spotify o reproduce una canción',
      podcastBadge: 'PODCAST',
      trackLabel: 'canción',
      episodeLabel: 'episodio',
      artistLabel: 'artista',
      showLabel: 'podcast',
      albumLabel: 'álbum',
      statusLabel: 'estado',
      progressLabel: 'progreso',
      playing: 'reproduciendo',
      paused: 'última reproducida',
      offline: 'desconectado',
    },
    en: {
      nowPlaying: 'Now Playing',
      recentlyPlayed: 'Recently Played',
      offlineTitle: 'Nothing playing recently',
      offlineSubtitle: 'Connect Spotify or play a track',
      podcastBadge: 'PODCAST',
      trackLabel: 'track',
      episodeLabel: 'episode',
      artistLabel: 'artist',
      showLabel: 'show',
      albumLabel: 'album',
      statusLabel: 'status',
      progressLabel: 'progress',
      playing: 'playing',
      paused: 'recently played',
      offline: 'offline',
    },
  };

  return dict[lang] || dict.es;
}

/**
 * Generates CSS custom properties for dark, light, or GitHub-adaptive transparent themes.
 * @param {'dark' | 'light' | 'transparent'} theme
 * @returns {string}
 */
export function getThemeStyles(theme = 'dark') {
  if (theme === 'light') {
    return `
      :root {
        --bg: #ffffff;
        --bg-secondary: #f6f8fa;
        --border: #d0d7de;
        --text-primary: #1f2328;
        --text-secondary: #59636e;
        --text-muted: #818b98;
        --accent: #1db954;
        --track-bg: #e6ebf1;
        --term-prompt: #1a7f37;
        --term-key: #0969da;
        --term-header: #f6f8fa;
      }
    `;
  }

  if (theme === 'transparent') {
    return `
      :root {
        --bg: transparent;
        --bg-secondary: rgba(128, 128, 128, 0.12);
        --border: rgba(128, 128, 128, 0.35);
        --text-primary: #1f2328;
        --text-secondary: #57606a;
        --text-muted: #6e7781;
        --accent: #1db954;
        --track-bg: rgba(128, 128, 128, 0.25);
        --term-prompt: #1a7f37;
        --term-key: #0969da;
        --term-header: rgba(128, 128, 128, 0.12);
      }
      @media (prefers-color-scheme: dark) {
        :root {
          --text-primary: #f0f6fc;
          --text-secondary: #9198a1;
          --text-muted: #6e7681;
          --term-prompt: #3fb950;
          --term-key: #58a6ff;
        }
      }
    `;
  }

  // Default: dark
  return `
    :root {
      --bg: #0d1117;
      --bg-secondary: #161b22;
      --border: #30363d;
      --text-primary: #f0f6fc;
      --text-secondary: #9198a1;
      --text-muted: #6e7681;
      --accent: #1db954;
      --track-bg: #262c36;
      --term-prompt: #3fb950;
      --term-key: #58a6ff;
      --term-header: #161b22;
    }
  `;
}
