/**
 * City map: an illustrated route board + its mandatory plain-list fallback.
 * The SVG is a navigation aid only — every district is also a heading, a list
 * and a link, so nothing depends on the artwork.
 */
import type { District, Snapshot } from '../types.js';
import { DISTRICTS, LINKS, districtGames } from '../logic/data.js';
import { esc, gameCard, requireEl, titleCase, ul } from './dom.js';

interface Marker {
  x: number;
  y: number;
}

/** Marker positions on the 820x480 board. Decorative geometry, real content. */
const MARKERS: Record<string, Marker> = {
  'junction': { x: 70, y: 190 },
  'night-market': { x: 265, y: 70 },
  'arena': { x: 480, y: 150 },
  'oddments': { x: 660, y: 60 },
  'story-row': { x: 250, y: 330 },
  'workshop': { x: 500, y: 350 },
  'hangout': { x: 690, y: 300 },
};

const LINKS_EDGES: [string, string][] = [
  ['junction', 'night-market'],
  ['night-market', 'arena'],
  ['arena', 'oddments'],
  ['junction', 'story-row'],
  ['arena', 'workshop'],
  ['workshop', 'hangout'],
  ['story-row', 'workshop'],
  ['night-market', 'story-row'],
];

export interface MapState {
  selected: string | null;
}

function districtCount(snapshot: Snapshot, d: District): string {
  if (d.linkTo) return 'Guide';
  const n = districtGames(snapshot, d).length;
  return n === 1 ? '1 game' : `${n} games`;
}

export function renderMap(snapshot: Snapshot, state: MapState): void {
  const node = requireEl('map-board');

  const edges = LINKS_EDGES.map(([a, b]) => {
    const pa = MARKERS[a];
    const pb = MARKERS[b];
    if (!pa || !pb) return '';
    return `<line x1="${pa.x}" y1="${pa.y}" x2="${pb.x}" y2="${pb.y}" class="map-route" />`;
  }).join('');

  const markers = DISTRICTS.map((d) => {
    const pos = MARKERS[d.id];
    if (!pos) return '';
    const count = districtCount(snapshot, d);
    const selected = state.selected === d.id;
    const w = 150;
    const h = 62;
    return `
    <a class="map-marker${selected ? ' is-selected' : ''}" href="#district-${d.id}"
       data-district="${d.id}" aria-label="${esc(d.name)}: ${esc(count)} — ${esc(d.blurb)}"
       ${selected ? 'aria-current="true"' : ''}>
      <rect x="${pos.x - w / 2}" y="${pos.y - h / 2}" width="${w}" height="${h}" rx="10" />
      <text x="${pos.x}" y="${pos.y - 6}" text-anchor="middle" class="map-marker__name">${esc(d.name)}</text>
      <text x="${pos.x}" y="${pos.y + 15}" text-anchor="middle" class="map-marker__count">${esc(count)}</text>
    </a>`;
  }).join('');

  node.innerHTML = `
    <svg class="map-svg" viewBox="0 0 820 480" role="group"
         aria-label="Illustrated route board of start.ng City districts. The same districts are listed below as plain links.">
      <rect x="0" y="0" width="820" height="480" rx="18" class="map-bg" />
      <g class="map-grid" aria-hidden="true">
        ${Array.from({ length: 11 }, (_, i) => `<line x1="${i * 82}" y1="0" x2="${i * 82}" y2="480" />`).join('')}
        ${Array.from({ length: 7 }, (_, i) => `<line x1="0" y1="${i * 80}" x2="820" y2="${i * 80}" />`).join('')}
      </g>
      <g aria-hidden="true">${edges}</g>
      <g>${markers}</g>
    </svg>
    <p class="map-caption">Map is a shortcut, not the only way in — every district is also listed below.</p>`;
}

export function renderDistrictList(snapshot: Snapshot, state: MapState): void {
  const node = requireEl('district-list');
  node.innerHTML = DISTRICTS.map((d) => {
    const games = d.linkTo ? [] : districtGames(snapshot, d);
    const featured = games.slice(0, 3);
    const count = d.linkTo ? 'Guide' : districtCount(snapshot, d);
    const selected = state.selected === d.id;
    return `
    <li class="district${selected ? ' is-selected' : ''}" id="district-${d.id}">
      <div class="district__head">
        <h3 class="district__name">${esc(d.name)}</h3>
        <span class="district__count">${esc(count)}</span>
      </div>
      <p class="district__blurb">${esc(d.blurb)}</p>
      ${featured.length
        ? `<ul class="district__featured">${featured.map((g) => `
            <li><a href="${esc(g.url)}" target="_blank" rel="noopener" data-visit="${esc(g.name)}">${esc(g.name)}</a>
                <span class="muted">by ${esc(g.by)}</span></li>`).join('')}</ul>`
        : ''}
      <p class="district__actions">
        ${d.linkTo
          ? `<a class="btn btn--ghost" href="${esc(d.linkTo.url)}" target="_blank" rel="noopener">${esc(d.linkTo.label)} ↗</a>`
          : `<button type="button" class="btn btn--ghost" data-district="${d.id}" aria-expanded="${selected}">View ${games.length} games</button>
             <a class="btn btn--ghost" href="${LINKS.category(d.categories[0] ?? '')}" target="_blank" rel="noopener">Official category ↗</a>`}
      </p>
    </li>`;
  }).join('');
}

export function renderDistrictDetail(snapshot: Snapshot, state: MapState): void {
  const node = requireEl('district-detail');
  if (!state.selected) {
    const d = DISTRICTS.find((x) => x.id === state.selected);
    node.innerHTML = `<p class="muted">Pick a marker or “View games” to see its destinations here.${d ? '' : ''}</p>`;
    return;
  }
  const d = DISTRICTS.find((x) => x.id === state.selected);
  if (!d) { node.innerHTML = ''; return; }
  const games = districtGames(snapshot, d);
  const cats = d.categories.map((c) => titleCase(c)).join(', ');
  node.innerHTML = `
    <h3 class="detail-title" id="district-detail-title" tabindex="-1">${esc(d.name)}
      <span class="detail-count">${games.length} games</span></h3>
    <p class="muted">From real categories: ${esc(cats)}.</p>
    ${games.length
      ? ul(games.slice(0, 8).map((g) => gameCard(g, { headingLevel: 4 })))
      : `<p>No games are in this district right now.</p>`}
    <p><button type="button" class="btn btn--ghost" data-district-clear>Back to the whole map</button></p>`;
}
