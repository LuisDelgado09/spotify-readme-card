import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getMockSpotifyData } from '../lib/spotify.js';
import { parseQueryParams } from '../lib/utils.js';
import { renderSpotifySvg } from '../templates/index.js';

describe('renderSpotifySvg', () => {
  const mockTrack = getMockSpotifyData();

  it('renders a valid card SVG with escaped XML and Base64 cover', () => {
    const track = {
      ...mockTrack,
      title: 'A & B <Live>',
      artist: 'Artist "One"',
    };
    const svg = renderSpotifySvg(track, parseQueryParams({ layout: 'card' }));

    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(svg.includes('A &amp; B &lt;Live&gt;'));
    assert.ok(svg.includes('Artist &quot;One&quot;'));
    assert.ok(svg.includes('data:image/svg+xml;base64,'));
    assert.ok(svg.includes('progress-fill playing'));
  });

  it('renders a valid terminal SVG with Spotify attribution and episode badge', () => {
    const episode = {
      ...mockTrack,
      type: 'episode',
      title: 'Systems Architecture Deep Dive',
      artist: 'Engineering Podcast',
    };
    const svg = renderSpotifySvg(
      episode,
      parseQueryParams({ layout: 'terminal', lang: 'en', theme: 'transparent' })
    );

    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(svg.includes('--type=podcast'));
    assert.ok(svg.includes('episode'));
    assert.ok(svg.includes('show'));
  });

  it('renders a graceful offline fallback SVG when track is null', () => {
    const svg = renderSpotifySvg(null, parseQueryParams({ layout: 'card', lang: 'es' }));

    assert.ok(svg.startsWith('<svg '));
    assert.ok(svg.endsWith('</svg>'));
    assert.ok(svg.includes('Sin reproducción reciente'));
    assert.ok(!svg.includes('progress-fill playing'));
  });

  it('respects hide_status and hide_progress flags', () => {
    const svg = renderSpotifySvg(
      mockTrack,
      parseQueryParams({ layout: 'card', hide_status: 'true', hide_progress: 'true' })
    );

    assert.ok(!svg.includes('class="status"'));
    assert.ok(!svg.includes('class="progress-fill'));
  });
});
