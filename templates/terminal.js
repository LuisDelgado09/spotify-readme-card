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
 * Renders the "terminal" (Neofetch / console) SVG layout.
 * @param {import('../lib/spotify.js').SpotifyTrack | null} track
 * @param {ReturnType<import('../lib/utils.js').parseQueryParams>} options
 * @returns {string}
 */
export function renderTerminal(track, options) {
  const { theme, lang, radius, hideStatus, hideProgress } = options;
  const t = getTranslations(lang);
  const themeCss = getThemeStyles(theme);

  const width = 520;
  const height = 176;
  const headerH = 28;
  const coverSize = 92;
  const coverX = 18;
  const coverY = 66;
  const infoX = 128;
  const valueX = 204;
  const valueMaxW = 300;
  const barWidth = 176;

  const isOffline = !track;
  const isPlaying = Boolean(track?.isPlaying);
  const isEpisode = track?.type === 'episode';

  const titleKey = isEpisode ? t.episodeLabel : t.trackLabel;
  const artistKey = isEpisode ? t.showLabel : t.artistLabel;

  const titleVal = escapeXml(
    truncateText(isOffline ? t.offlineTitle : track.title, 28)
  );
  const artistVal = escapeXml(
    truncateText(isOffline ? t.offlineSubtitle : track.artist, 30)
  );
  const albumVal = escapeXml(truncateText(track?.album || '—', 30));

  const statusVal = isOffline
    ? t.offline
    : isPlaying
      ? `▶ ${t.playing}`
      : `❚❚ ${t.paused}`;

  const durationMs = track?.durationMs || 0;
  const progressMs = isPlaying ? Math.min(track?.progressMs || 0, durationMs) : 0;
  const showProgress = !hideProgress && !isOffline && durationMs > 0;

  const ratio = durationMs > 0 ? Math.max(0, Math.min(1, progressMs / durationMs)) : 0;
  const initialBarW = Number((barWidth * ratio).toFixed(2));
  const remainingSec = Math.max(1, Math.round((durationMs - progressMs) / 1000));

  const coverMarkup = track?.coverBase64
    ? `
      <image
        href="${track.coverBase64}"
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        clip-path="url(#term-cover-clip)"
        preserveAspectRatio="xMidYMid slice"
      />
      <rect
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        rx="4"
        fill="none"
        stroke="var(--border)"
      />
    `
    : `
      <rect
        x="${coverX}"
        y="${coverY}"
        width="${coverSize}"
        height="${coverSize}"
        rx="4"
        fill="var(--bg-secondary)"
        stroke="var(--border)"
      />
      <text x="${coverX + coverSize / 2}" y="${coverY + 44}" text-anchor="middle" class="ascii">♫</text>
      <text x="${coverX + coverSize / 2}" y="${coverY + 62}" text-anchor="middle" class="muted">spotify</text>
    `;

  const eqMarkup = isPlaying
    ? `
      <g transform="translate(${width - 34}, 9)">
        <rect class="eq-bar eq-1" x="0" y="2" width="2.2" height="8" rx="1"/>
        <rect class="eq-bar eq-2" x="4" y="0" width="2.2" height="10" rx="1"/>
        <rect class="eq-bar eq-3" x="8" y="3" width="2.2" height="7" rx="1"/>
        <rect class="eq-bar eq-4" x="12" y="1" width="2.2" height="9" rx="1"/>
      </g>
    `
    : '';

  const rows = [
    { key: titleKey, value: titleVal, cls: 'val-primary' },
    { key: artistKey, value: artistVal, cls: 'val-secondary' },
  ];

  if (!isOffline && track.album) {
    rows.push({ key: t.albumLabel, value: albumVal, cls: 'val-muted' });
  }

  if (!hideStatus) {
    rows.push({
      key: t.statusLabel,
      value: escapeXml(statusVal),
      cls: isPlaying ? 'val-accent' : 'val-muted',
    });
  }

  const startY = 81;
  const lineGap = 19;

  const rowsMarkup = rows
    .map((row, idx) => {
      const y = startY + idx * lineGap;
      return `
        <text x="${infoX}" y="${y}" class="key">${escapeXml(row.key)}</text>
        <text x="${valueX - 10}" y="${y}" class="muted">:</text>
        <text x="${valueX}" y="${y}" class="${row.cls}">${row.value}</text>
      `;
    })
    .join('');

  const progressY = startY + rows.length * lineGap - 1;
  const progressMarkup = showProgress
    ? `
      <text x="${infoX}" y="${progressY}" class="key">${escapeXml(t.progressLabel)}</text>
      <text x="${valueX - 10}" y="${progressY}" class="muted">:</text>
      <g transform="translate(${valueX}, ${progressY - 7})">
        <rect x="0" y="0" width="${barWidth}" height="6" rx="2" fill="var(--track-bg)"/>
        <rect
          class="${isPlaying ? 'progress-fill playing' : 'progress-fill'}"
          x="0"
          y="0"
          width="${initialBarW}"
          height="6"
          rx="2"
          fill="var(--accent)"
        />
        <text x="${barWidth + 10}" y="6.5" class="time">${formatTime(progressMs)} / ${formatTime(durationMs)}</text>
      </g>
    `
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Spotify Terminal: ${titleVal} - ${artistVal}">
  <title>Spotify Terminal: ${titleVal} — ${artistVal}</title>
  <defs>
    <clipPath id="term-outer-clip">
      <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}"/>
    </clipPath>
    <clipPath id="term-cover-clip">
      <rect x="${coverX}" y="${coverY}" width="${coverSize}" height="${coverSize}" rx="4"/>
    </clipPath>
    <clipPath id="term-values-clip">
      <rect x="${infoX}" y="64" width="${width - infoX - 14}" height="104"/>
    </clipPath>
    <style>
      ${themeCss}
      .term-bg { fill: var(--bg); stroke: var(--border); stroke-width: 1; }
      .term-header { fill: var(--term-header); }
      .term-divider { stroke: var(--border); stroke-width: 1; }
      text { font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
      .win-title { font-size: 11px; fill: var(--text-muted); }
      .prompt-sym { font-size: 12px; font-weight: 700; fill: var(--term-prompt); }
      .prompt-cmd { font-size: 12px; fill: var(--text-primary); }
      .key { font-size: 11.5px; font-weight: 700; fill: var(--term-key); }
      .val-primary { font-size: 12px; font-weight: 700; fill: var(--text-primary); }
      .val-secondary { font-size: 11.5px; fill: var(--text-secondary); }
      .val-muted { font-size: 11.5px; fill: var(--text-muted); }
      .val-accent { font-size: 11.5px; font-weight: 600; fill: var(--accent); }
      .muted { font-size: 11.5px; fill: var(--text-muted); }
      .ascii { font-size: 26px; fill: var(--accent); }
      .time { font-size: 10.5px; fill: var(--text-muted); }
      .cursor { fill: var(--term-prompt); animation: blink 1.1s steps(1, end) infinite; }
      @keyframes blink {
        0%, 50% { opacity: 1; }
        51%, 100% { opacity: 0; }
      }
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

  <g clip-path="url(#term-outer-clip)">
    <rect x="0" y="0" width="${width}" height="${height}" fill="var(--bg)"/>
    <rect class="term-header" x="0" y="0" width="${width}" height="${headerH}"/>
    <line class="term-divider" x1="0" y1="${headerH}" x2="${width}" y2="${headerH}"/>
  </g>
  <rect class="term-bg" x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${radius}" fill="none"/>

  <!-- Window controls -->
  <circle cx="18" cy="14" r="4.5" fill="#ff5f56"/>
  <circle cx="33" cy="14" r="4.5" fill="#ffbd2e"/>
  <circle cx="48" cy="14" r="4.5" fill="#27c93f"/>
  <g transform="translate(${isPlaying ? width - 54 : width - 28}, 7) scale(0.58)">
    <path d="${SPOTIFY_ICON_PATH}" fill="var(--accent)"/>
  </g>
  <text x="${width / 2}" y="18" text-anchor="middle" class="win-title">spotify@github — zsh</text>
  ${eqMarkup}

  <!-- Command prompt -->
  <text x="18" y="49" class="prompt-sym">$</text>
  <text x="30" y="49" class="prompt-cmd">spotify --now-playing${isEpisode ? ' --type=podcast' : ''}</text>
  ${isPlaying ? `<rect class="cursor" x="${isEpisode ? 316 : 196}" y="39" width="7" height="12" rx="1"/>` : ''}

  ${coverMarkup}

  <g clip-path="url(#term-values-clip)">
    ${rowsMarkup}
  </g>
  ${progressMarkup}
</svg>`;
}
