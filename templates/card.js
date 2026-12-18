import {
  escapeXml,
  formatTime,
  getThemeStyles,
  getTranslations,
  truncateText,
} from '../lib/utils.js';

const SPOTIFY_ICON_PATH =
  'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.72 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z';

/**
 * Renders the default "card" SVG layout.
 * @param {import('../lib/spotify.js').SpotifyTrack | null} track
 * @param {ReturnType<import('../lib/utils.js').parseQueryParams>} options
 * @returns {string}
 */
export function renderCard(track, options) {
  const { theme, lang, radius, hideStatus, hideProgress } = options;
  const t = getTranslations(lang);
  const themeCss = getThemeStyles(theme);

  const width = 480;
  const height = 136;
  const coverSize = 96;
  const coverX = 20;
  const coverY = 20;
  const textX = 132;
  const textMaxWidth = 310;
  const barWidth = 328;

  const isOffline = !track;
  const isPlaying = Boolean(track?.isPlaying);
  const isEpisode = track?.type === 'episode';

  const statusText = isOffline
    ? t.offline
    : isPlaying
      ? t.nowPlaying
      : t.recentlyPlayed;

  const rawTitle = isOffline ? t.offlineTitle : track.title;
  const rawSubtitle = isOffline ? t.offlineSubtitle : track.artist;

  const title = escapeXml(truncateText(rawTitle, 30));
  const subtitle = escapeXml(truncateText(rawSubtitle, 38));

  const durationMs = track?.durationMs || 0;
  const progressMs = isPlaying ? Math.min(track?.progressMs || 0, durationMs) : 0;
  const showProgress = !hideProgress && !isOffline && durationMs > 0;

  const ratio = durationMs > 0 ? Math.max(0, Math.min(1, progressMs / durationMs)) : 0;
  const initialBarW = Number((barWidth * ratio).toFixed(2));
  const remainingSec = Math.max(1, Math.round((durationMs - progressMs) / 1000));

  const titleY = hideStatus ? 50 : 60;
  const subtitleY = hideStatus ? 74 : 82;

  const coverMarkup = track?.coverBase64
    ? `
      <image
        href="${track.coverBase64}"
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        clip-path="url(#cover-clip)"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        rx="8"
        fill="none"
        stroke="var(--border)"
        stroke-opacity="0.5"
      />
    `
    : `
      <rect
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        rx="8"
        fill="var(--bg-secondary)"
        stroke="var(--border)"
      />
      <g transform="translate(${coverX + 30}, ${coverY + 30}) scale(1.5)">
        <path d="${SPOTIFY_ICON_PATH}" fill="var(--accent)" opacity="0.85"/>
      </g>
    `;

  const equalizerMarkup = isPlaying
    ? `
      <g transform="translate(${textX}, 23)">
        <rect class="eq-bar eq-1" x="0" y="2" width="2.5" height="10" rx="1.25"/>
        <rect class="eq-bar eq-2" x="4.5" y="0" width="2.5" height="12" rx="1.25"/>
        <rect class="eq-bar eq-3" x="9" y="3" width="2.5" height="9" rx="1.25"/>
        <rect class="eq-bar eq-4" x="13.5" y="1" width="2.5" height="11" rx="1.25"/>
      </g>
    `
    : `
      <circle cx="${textX + 5}" cy="29" r="3.5" fill="${isOffline ? 'var(--text-muted)' : 'var(--accent)'}" opacity="${isOffline ? '0.6' : '0.8'}"/>
    `;

  const statusX = isPlaying ? textX + 23 : textX + 15;

  const statusMarkup = hideStatus
    ? ''
    : `
      ${equalizerMarkup}
      <text x="${statusX}" y="33" class="status">${escapeXml(statusText)}</text>
      ${
        isEpisode
          ? `
            <rect x="${width - 104}" y="20" width="54" height="17" rx="8.5" fill="var(--accent)" fill-opacity="0.16"/>
            <text x="${width - 77}" y="31.5" text-anchor="middle" class="badge">${t.podcastBadge}</text>
          `
          : ''
      }
    `;

  const progressMarkup = showProgress
    ? `
      <g transform="translate(${textX}, 98)">
        <rect x="0" y="0" width="${barWidth}" height="5" rx="2.5" fill="var(--track-bg)"/>
        <rect
          class="${isPlaying ? 'progress-fill playing' : 'progress-fill'}"
          x="0"
          y="0"
          width="${initialBarW}"
          height="5"
          rx="2.5"
          fill="var(--accent)"
        />
        <text x="0" y="19" class="time">${formatTime(progressMs)}</text>
        <text x="${barWidth}" y="19" text-anchor="end" class="time">${formatTime(durationMs)}</text>
      </g>
    `
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(statusText)}: ${title} - ${subtitle}">
  <title>${escapeXml(statusText)}: ${title} — ${subtitle}</title>
  <defs>
    <clipPath id="cover-clip">
      <rect x="${coverX}" y="${coverY}" width="${coverSize}" height="${coverSize}" rx="8"/>
    </clipPath>
    <clipPath id="text-clip">
      <rect x="${textX}" y="36" width="${textMaxWidth}" height="56"/>
    </clipPath>
    <style>
      ${themeCss}
      .card-bg { fill: var(--bg); stroke: var(--border); stroke-width: 1; }
      text { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; }
      .status { font-size: 11px; font-weight: 600; fill: var(--text-secondary); letter-spacing: 0.02em; text-transform: uppercase; }
      .badge { font-size: 9px; font-weight: 700; fill: var(--accent); letter-spacing: 0.05em; }
      .title { font-size: 16px; font-weight: 700; fill: var(--text-primary); }
      .subtitle { font-size: 13px; font-weight: 400; fill: var(--text-secondary); }
      .time { font-size: 10.5px; font-weight: 500; fill: var(--text-muted); font-variant-numeric: tabular-nums; }
      .eq-bar { fill: var(--accent); transform-box: fill-box; transform-origin: bottom center; }
      .eq-1 { animation: eq 0.9s ease-in-out infinite alternate; }
      .eq-2 { animation: eq 0.65s ease-in-out 0.15s infinite alternate; }
      .eq-3 { animation: eq 1.05s ease-in-out 0.3s infinite alternate; }
      .eq-4 { animation: eq 0.75s ease-in-out 0.1s infinite alternate; }
      @keyframes eq {
        0% { transform: scaleY(0.28); }
        100% { transform: scaleY(1); }
      }
      .progress-fill.playing {
        animation: progress-advance ${remainingSec}s linear forwards;
      }
      @keyframes progress-advance {
        from { width: ${initialBarW}px; }
        to { width: ${barWidth}px; }
      }
    </style>
  </defs>

  <rect class="card-bg" x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}"/>

  ${coverMarkup}

  <g transform="translate(${width - 38}, 18) scale(0.82)">
    <path d="${SPOTIFY_ICON_PATH}" fill="var(--accent)"/>
  </g>

  ${statusMarkup}

  <g clip-path="url(#text-clip)">
    <text x="${textX}" y="${titleY}" class="title">${title}</text>
    <text x="${textX}" y="${subtitleY}" class="subtitle">${subtitle}</text>
  </g>

  ${progressMarkup}
</svg>`;
}
