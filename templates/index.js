import { renderCard } from './card.js';
import { renderTerminal } from './terminal.js';

const LAYOUTS = {
  card: renderCard,
  terminal: renderTerminal,
};

/**
 * Renders the requested SVG layout for the given track and options.
 * @param {import('../lib/spotify.js').SpotifyTrack | null} track
 * @param {ReturnType<import('../lib/utils.js').parseQueryParams>} options
 * @returns {string}
 */
export function renderSpotifySvg(track, options) {
  const renderer = LAYOUTS[options.layout] || renderCard;
  return renderer(track, options);
}
