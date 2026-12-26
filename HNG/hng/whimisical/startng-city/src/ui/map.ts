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
  'junction': { x: 96, y: 190 },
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

/* ------------------------------ the danfo ------------------------------
 * One small bus lives on the board. Pick a district and it drives there along the dotted
 * routes (passing behind the stops, then parking on top of yours); the stop gives one bounce.
 * Click the bus and it jumps and shakes (and buzzes on phones that support it).
 * Purely decorative: aria-hidden, no tab stop, nothing runs on its own, and none of it
 * happens under prefers-reduced-motion. */

const BOX_W = 168;
const BOX_H = 62;
const MS_PER_UNIT = 3.6;
const MIN_TRIP_MS = 900;
const MAX_TRIP_MS = 2600;

let danfoAt: string | null = null; // district the bus is parked on (null until first paint)
let danfoFacing: 1 | -1 = 1;       // 1 = nose right
let lastSelected: string | null = null;
let shakeAnim: Animation | null = null;
let trip = 0; // bumps on every render so a stale trip never bounces the wrong stop

function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Where the bus sits when parked: wheels resting on the top edge of the stop. */
function parkSpot(id: string): Marker {
  const m = MARKERS[id] ?? MARKERS['junction']!;
  return { x: m.x, y: m.y - BOX_H / 2 + 2 };
}

function centerOf(id: string): Marker {
  return MARKERS[id] ?? MARKERS['junction']!;
}

/** Shortest hop-by-hop route along the dotted lines. */
function routeBetween(from: string, to: string): string[] {
  if (from === to) return [from];
  const next = new Map<string, string[]>();
  for (const [a, b] of LINKS_EDGES) {
    next.set(a, [...(next.get(a) ?? []), b]);
    next.set(b, [...(next.get(b) ?? []), a]);
  }
  const prev = new Map<string, string>();
  const queue = [from];
  const seen = new Set([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur === to) break;
    for (const n of next.get(cur) ?? []) {
      if (seen.has(n)) continue;
      seen.add(n);
      prev.set(n, cur);
      queue.push(n);
    }
  }
  if (!prev.has(to)) return [from, to]; // no dotted route: go straight
  const path = [to];
  while (path[0] !== from) path.unshift(prev.get(path[0]!)!);
  return path;
}

const place = (p: Marker, facing: number): string => `translate(${p.x}px, ${p.y}px) scale(${facing}, 1)`;

function danfoMarkup(at: string): string {
  const p = parkSpot(at);
  return `
      <g id="map-danfo" class="map-danfo" aria-hidden="true" style="transform: ${place(p, danfoFacing)}">
        <rect class="map-danfo__hit" x="-24" y="-28" width="48" height="34" />
        <g class="map-danfo__body">
          <rect class="danfo-shell" x="-17" y="-18" width="34" height="13" rx="3.5" />
          <rect class="danfo-stripe" x="-17" y="-11.4" width="34" height="2" />
          <rect class="danfo-win" x="-14" y="-16" width="6" height="4" rx="1" />
          <rect class="danfo-win" x="-6" y="-16" width="6" height="4" rx="1" />
          <rect class="danfo-win" x="2" y="-16" width="6" height="4" rx="1" />
          <rect class="danfo-win" x="10" y="-16" width="5" height="4" rx="1" />
          <circle class="danfo-wheel" cx="-9" cy="-3.4" r="3.4" />
          <circle class="danfo-wheel" cx="9" cy="-3.4" r="3.4" />
        </g>
      </g>`;
}

/** Drive the bus along the dotted routes. Resolves when it has parked. */
function driveDanfo(from: string, to: string): Promise<void> {
  const bus = document.getElementById('map-danfo');
  if (!bus) return Promise.resolve();

  // park -> into the stop -> along the routes -> out onto the new stop's roof
  const pts: Marker[] = [parkSpot(from), ...routeBetween(from, to).map(centerOf), parkSpot(to)];
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    cum.push(cum[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = cum[cum.length - 1]!;
  if (total === 0) return Promise.resolve();

  let facing = danfoFacing;
  const frames: Keyframe[] = [{ offset: 0, transform: place(pts[0]!, facing) }];
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i]!.x - pts[i - 1]!.x;
    if (Math.abs(dx) > 4 && (dx > 0 ? 1 : -1) !== facing) {
      facing = dx > 0 ? 1 : -1;
      // turn around on the spot (same offset = instant flip, no squashing through zero)
      frames.push({ offset: cum[i - 1]! / total, transform: place(pts[i - 1]!, facing) });
    }
    frames.push({ offset: cum[i]! / total, transform: place(pts[i]!, facing) });
  }
  danfoFacing = facing;

  const duration = Math.min(MAX_TRIP_MS, Math.max(MIN_TRIP_MS, total * MS_PER_UNIT));
  const anim = bus.animate(frames, { duration, easing: 'linear', fill: 'forwards' });
  const finalTransform = place(pts[pts.length - 1]!, facing);
  return anim.finished.then(
    () => { bus.style.transform = finalTransform; anim.cancel(); },
    () => { /* cancelled by a re-render: the new bus is already parked */ },
  );
}

/** One quick double-bounce on the stop the bus has arrived at. Resolves once it has been seen. */
function bounceStop(id: string): Promise<void> {
  if (reducedMotion()) return Promise.resolve();
  const stop = document.querySelector(`.map-marker[data-district="${id}"]`);
  stop?.animate(
    [
      { transform: 'translateY(0)', easing: 'ease-out' },
      { transform: 'translateY(-8px)', easing: 'ease-in', offset: 0.28 },
      { transform: 'translateY(0)', easing: 'ease-out', offset: 0.55 },
      { transform: 'translateY(-3px)', easing: 'ease-in', offset: 0.75 },
      { transform: 'translateY(0)' },
    ],
    { duration: 520 },
  );
  return new Promise((resolve) => { window.setTimeout(resolve, 340); });
}

/** Click the bus: it hops, lands with a squash, then rattles. */
function jumpAndShake(body: Element): void {
  if (reducedMotion()) return;
  try { navigator.vibrate([30, 45, 30, 45, 30]); } catch { /* no haptics here */ }
  shakeAnim?.cancel();
  const pose = (dx: number, dy: number, rot: number, sx = 1, sy = 1): string =>
    `translate(${dx}px, ${dy}px) rotate(${rot}deg) scale(${sx}, ${sy})`;
  shakeAnim = body.animate(
    [
      { offset: 0, transform: pose(0, 0, 0), easing: 'ease-out' },
      { offset: 0.1, transform: pose(0, 1.5, 0, 1.12, 0.86), easing: 'ease-out' },
      { offset: 0.32, transform: pose(0, -20, 0, 0.92, 1.1), easing: 'ease-in' },
      { offset: 0.5, transform: pose(0, 0, 0, 1.1, 0.88), easing: 'linear' },
      { offset: 0.56, transform: pose(-2.6, 0, -4) },
      { offset: 0.62, transform: pose(2.6, 0, 4) },
      { offset: 0.68, transform: pose(-2.6, 0, -4) },
      { offset: 0.74, transform: pose(2.6, 0, 4) },
      { offset: 0.8, transform: pose(-1.8, 0, -3) },
      { offset: 0.86, transform: pose(1.8, 0, 3) },
      { offset: 0.92, transform: pose(-0.8, 0, -1) },
      { offset: 1, transform: pose(0, 0, 0) },
    ],
    { duration: 780 },
  );
}

function wireDanfo(): void {
  const bus = document.getElementById('map-danfo');
  const body = bus?.querySelector('.map-danfo__body');
  if (!bus || !body) return;
  bus.addEventListener('click', (e) => { e.preventDefault(); jumpAndShake(body); });
}

function districtCount(snapshot: Snapshot, d: District): string {
  if (d.linkTo) return 'Guide';
  const n = districtGames(snapshot, d).length;
  return n === 1 ? '1 game' : `${n} games`;
}

/**
 * Draws the board. The returned promise resolves once the danfo has parked on the picked
 * district (and the stop has bounced), so callers can wait before scrolling away from the map.
 * It resolves immediately when nothing animates.
 */
export function renderMap(snapshot: Snapshot, state: MapState): Promise<void> {
  const node = requireEl('map-board');

  // where the bus is now, and where this render wants it
  const target = state.selected && MARKERS[state.selected] ? state.selected : null;
  const from = danfoAt ?? target ?? 'junction';
  const to = target ?? from;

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
<<<<<<< HEAD
    const w = BOX_W;
    const h = BOX_H;
=======
    const w = 168;
    const h = 62;
>>>>>>> 2ae4d022867fb9e74c46d8fb965b883536abcb9b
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
      ${danfoMarkup(from)}
      <g>${markers}</g>
    </svg>
    <p class="map-caption">Map is a shortcut, not the only way in — every district is also listed below.</p>`;

  wireDanfo();

  const firstPaint = danfoAt === null;
  const newPick = target !== null && target !== lastSelected;
  const mine = ++trip;
  danfoAt = to;
  lastSelected = target;
  if (firstPaint || reducedMotion()) {
    // no choreography: just park the bus where it belongs
    document.getElementById('map-danfo')?.style.setProperty('transform', place(parkSpot(to), danfoFacing));
    return Promise.resolve();
  }
  if (to !== from) {
    return driveDanfo(from, to).then(() => (mine === trip ? bounceStop(to) : undefined));
  }
  return newPick ? bounceStop(to) : Promise.resolve();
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
