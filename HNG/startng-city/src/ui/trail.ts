/**
 * Play Trail preview + New in the City + editorial Game Routes.
 *
 * The repository/API exposes no session-completion event, so the trail is
 * labelled as a *preview* built from the current selection — it never claims
 * that a game was finished or that a score exists.
 */
import type { Game, Snapshot } from '../types.js';
import { LINKS, isNewThisWeek, stableSort } from '../logic/data.js';
import { playTrailChain, recommendNext } from '../logic/recommend.js';
import { esc, gameCard, requireEl, ul } from './dom.js';

export interface TrailState {
  currentName: string | null;
  dismissed: string[];
  hidden: boolean;
}

export function currentGame(snapshot: Snapshot, state: TrailState): Game | null {
  if (state.currentName) {
    return snapshot.games.find((g) => g.name === state.currentName) ?? null;
  }
  // Honest default: today's challenge game, if one is published.
  const slug = snapshot.daily_challenge?.game_slug;
  return slug ? (snapshot.games.find((g) => g.name === slug) ?? null) : null;
}

export function renderTrail(snapshot: Snapshot, state: TrailState): void {
  const node = requireEl('play-trail-body');

  if (state.hidden) {
    node.innerHTML = `
      <p class="trail-dismissed" role="status">Trail dismissed — you are back to ordinary browsing.
        <button type="button" class="btn btn--ghost" data-trail-show>Show the trail again</button></p>`;
    return;
  }

  const current = currentGame(snapshot, state);
  const chain = playTrailChain(snapshot, current, { dismissed: state.dismissed });
  const rec = recommendNext(snapshot, current, { dismissed: state.dismissed });

  const head = current
    ? `<p class="trail-anchor">You opened <strong>${esc(current.name)}</strong> by ${esc(current.by)}
        <span class="muted">(this trail starts from your last stop — start.ng does not report game completion to this page)</span></p>`
    : `<p class="trail-anchor">No stop chosen yet — the trail starts from today’s challenge.
        <span class="muted">Nothing has been played in this browser yet.</span></p>`;

  if (chain.length === 0) {
    node.innerHTML = `${head}<p class="muted">No next stop can be justified from the current data.
      <a href="#directory">Browse the directory</a>.</p>`;
    return;
  }

  node.innerHTML = `
    ${head}
    <ol class="trail-steps">
      ${chain.map((step, i) => `
        <li class="trail-step" data-basis="${esc(step.basis)}">
          <span class="trail-step__kind">${i === 0 ? 'Next stop' : step.basis === 'event' ? 'Event' : 'Detour'}</span>
          <a class="trail-step__link" href="${esc(step.game.url)}" target="_blank" rel="noopener" data-visit="${esc(step.game.name)}">${esc(step.game.name)}</a>
          <span class="trail-step__by">by ${esc(step.game.by)}</span>
          <span class="trail-step__reason">${esc(step.reason)}</span>
        </li>`).join('')}
    </ol>
    <p class="trail-actions">
      ${rec ? `<a class="btn btn--play" href="${esc(rec.game.url)}" target="_blank" rel="noopener" data-visit="${esc(rec.game.name)}">Play the next stop ↗</a>` : ''}
      ${current ? `<a class="btn btn--ghost" href="${esc(current.url)}" target="_blank" rel="noopener">Play again</a>` : ''}
      <a class="btn btn--ghost" href="#city-map">Return to city map</a>
      <button type="button" class="btn btn--ghost" data-trail-hide>Not now — dismiss trail</button>
    </p>
    <p class="trail-share">
      <button type="button" class="btn btn--ghost" data-copy="${esc(location.origin + location.pathname)}">Copy link to this city view</button>
      <a class="btn btn--ghost" href="${LINKS.games}" target="_blank" rel="noopener">Share the full directory ↗</a>
    </p>`;
}

/** New in the City: games updated in the last 7 days (real updated_at). */
export function renderNewInCity(snapshot: Snapshot): void {
  const node = requireEl('new-in-city-body');
  const fresh = stableSort(snapshot.games.filter((g) => isNewThisWeek(g))).slice(0, 6);
  if (fresh.length === 0) {
    node.innerHTML = `<p class="muted">No game in the directory was updated this week.
      <a href="${LINKS.games}" target="_blank" rel="noopener">See everything on start.ng ↗</a></p>`;
    return;
  }
  node.innerHTML = `<p class="muted">start.ng does not separate brand-new games from updates, so this is honestly
    the <strong>last 7 days of activity</strong> from each game’s own update time.
    <a href="${LINKS.games}" target="_blank" rel="noopener">See everything on start.ng ↗</a></p>
    ${ul(fresh.map((g) => gameCard(g)))}`;
}

export interface GameRoute {
  id: string;
  title: string;
  blurb: string;
  categories: string[];
  count: number;
}

/** Editorial routes — clearly labelled as picks by this prototype, not start.ng staff. */
export const GAME_ROUTES: GameRoute[] = [
  {
    id: 'lagos-rush-hour',
    title: 'Lagos Rush Hour',
    blurb: 'Danfos, okadas and market runs — the city’s traffic, one game after another.',
    categories: ['lagos', 'racing-and-driving'],
    count: 4,
  },
  {
    id: 'five-minute-break',
    title: 'The 5-Minute Break',
    blurb: 'Games start.ng itself tags as five-minute fun. In, played, out.',
    categories: ['five-minute-fun'],
    count: 4,
  },
  {
    id: 'no-instructions',
    title: 'No Instructions Needed',
    blurb: 'Board and card games everyone already knows how to play.',
    categories: ['board-and-card', 'two-player-classics'],
    count: 4,
  },
  {
    id: 'night-market',
    title: 'Night Market',
    blurb: 'Markets, food and street life from the Nigerian-themed categories.',
    categories: ['markets-and-street-life', 'food-and-cooking'],
    count: 4,
  },
  {
    id: 'builders-first-week',
    title: 'Builder’s First Week',
    blurb: 'Four community games worth studying before you publish your own.',
    categories: ['coding-and-tech', 'educational'],
    count: 4,
  },
];

function routeGames(snapshot: Snapshot, route: GameRoute): Game[] {
  const wanted = new Set<string>();
  for (const slug of route.categories) {
    for (const name of snapshot.category_games[slug] ?? []) wanted.add(name);
  }
  return stableSort(snapshot.games.filter((g) => wanted.has(g.name))).slice(0, route.count);
}

export function renderGameRoutes(snapshot: Snapshot): void {
  const node = requireEl('game-routes-body');
  node.innerHTML = `
    <p class="muted">Editorial picks by this City prototype — real games, real links, no participation
      numbers or ratings invented. Times are not estimated because start.ng does not publish session length.</p>
    <ul class="route-board">
      ${GAME_ROUTES.map((r) => {
        const games = routeGames(snapshot, r);
        return `
        <li class="route-card" id="route-${r.id}">
          <h3 class="route-card__title">${esc(r.title)}</h3>
          <p class="route-card__blurb">${esc(r.blurb)}</p>
          <ol class="route-card__stops">
            ${games.map((g) => `
              <li><a href="${esc(g.url)}" target="_blank" rel="noopener" data-visit="${esc(g.name)}">${esc(g.name)}</a>
                  <span class="muted">by ${esc(g.by)}</span></li>`).join('')}
          </ol>
          <p class="route-card__actions">
            <button type="button" class="btn btn--ghost" data-copy="${esc(location.origin + location.pathname + '#route-' + r.id)}">Copy route link</button>
          </p>
        </li>`;
      }).join('')}
    </ul>`;
}
