import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  escapeXml,
  formatTime,
  getThemeStyles,
  getTranslations,
  parseQueryParams,
  truncateText,
} from '../lib/utils.js';

describe('escapeXml', () => {
  it('escapes all special XML characters', () => {
    const input = `Rock & Roll <"Live"> '2026'`;
    assert.equal(
      escapeXml(input),
      'Rock &amp; Roll &lt;&quot;Live&quot;&gt; &#39;2026&#39;'
    );
  });

  it('handles empty or undefined input safely', () => {
    assert.equal(escapeXml(''), '');
    assert.equal(escapeXml(undefined), '');
  });
});

describe('formatTime', () => {
  it('formats standard track durations as m:ss', () => {
    assert.equal(formatTime(0), '0:00');
    assert.equal(formatTime(65_000), '1:05');
    assert.equal(formatTime(217_400), '3:37');
  });

  it('formats podcast durations over 1 hour as h:mm:ss', () => {
    assert.equal(formatTime(3_661_000), '1:01:01');
  });

  it('clamps negative or invalid values to 0:00', () => {
    assert.equal(formatTime(-500), '0:00');
    assert.equal(formatTime(Number.NaN), '0:00');
  });
});

describe('truncateText', () => {
  it('keeps short strings intact', () => {
    assert.equal(truncateText('Daft Punk', 20), 'Daft Punk');
  });

  it('truncates long strings with an ellipsis', () => {
    const longTitle = 'A Very Long Track Title That Exceeds The Maximum Card Width';
    const out = truncateText(longTitle, 20);
    assert.ok(out.endsWith('…'));
    assert.ok(out.length < longTitle.length);
  });
});

describe('parseQueryParams', () => {
  it('returns safe defaults when query is empty', () => {
    assert.deepEqual(parseQueryParams({}), {
      layout: 'card',
      theme: 'dark',
      lang: 'es',
      radius: 12,
      hideStatus: false,
      hideProgress: false,
      mock: false,
    });
  });

  it('normalizes valid values and clamps out-of-range radius', () => {
    assert.deepEqual(
      parseQueryParams({
        layout: 'TERMINAL',
        theme: 'transparent',
        lang: 'en',
        radius: '999',
        hide_status: 'true',
        hide_progress: '1',
        mock: 'true',
      }),
      {
        layout: 'terminal',
        theme: 'transparent',
        lang: 'en',
        radius: 32,
        hideStatus: true,
        hideProgress: true,
        mock: true,
      }
    );
  });

  it('falls back to defaults for unknown layout, theme, or lang', () => {
    const parsed = parseQueryParams({
      layout: 'invalid',
      theme: 'neon',
      lang: 'fr',
      radius: '-10',
    });
    assert.equal(parsed.layout, 'card');
    assert.equal(parsed.theme, 'dark');
    assert.equal(parsed.lang, 'es');
    assert.equal(parsed.radius, 0);
  });
});

describe('getThemeStyles & getTranslations', () => {
  it('includes prefers-color-scheme media query for transparent theme', () => {
    const css = getThemeStyles('transparent');
    assert.match(css, /prefers-color-scheme:\s*dark/);
  });

  it('returns localized labels for es and en', () => {
    assert.equal(getTranslations('es').nowPlaying, 'Escuchando ahora');
    assert.equal(getTranslations('en').nowPlaying, 'Now Playing');
  });
});
