/** City Gate: the first screen — four honest route choices. */
import type { RouteId, Snapshot } from '../types.js';
import { selectRoute } from '../logic/recommend.js';
import { gameCard, requireEl, ul } from './dom.js';

export const ROUTES: { id: RouteId; label: string; hint: string }[] = [
  { id: 'quick', label: 'I have 2 minutes.', hint: 'Short, quick-start games' },
  { id: 'compete', label: 'I want to compete.', hint: 'Today’s tournament and leaderboards' },
  { id: 'strange', label: 'Show me something strange.', hint: 'New and odd corners of the city' },
  { id: 'build', label: 'I want to build.', hint: 'The Launchpad publishing route' },
];

export interface GateState {
  route: RouteId;
}

export function renderRouteChooser(state: GateState): void {
  const wrap = requireEl('route-chooser');
  wrap.innerHTML = ROUTES.map((r) => `
    <button type="button" class="route-btn" data-route="${r.id}"
      aria-pressed="${state.route === r.id}"
      aria-describedby="route-hint-${r.id}">
      <span class="route-btn__label">${r.label}</span>
      <span class="route-btn__hint" id="route-hint-${r.id}">${r.hint}</span>
    </button>`).join('');
}

export function renderDestinations(snapshot: Snapshot, state: GateState): void {
  const out = requireEl('route-outcome');
  const outcome = selectRoute(snapshot, state.route);

  if (outcome.redirectToLaunchpad) {
    out.innerHTML = `
      <p class="route-note">${outcome.note}</p>
      <p><a class="btn btn--play" href="#launchpad">Open the Launchpad ↓</a></p>`;
    return;
  }

  if (outcome.destinations.length === 0) {
    out.innerHTML = `
      <p class="route-note">${outcome.note}</p>
      <p class="route-note">Browse the <a href="#directory">full directory</a> instead.</p>`;
    return;
  }

  out.innerHTML = `
    <p class="route-note" id="route-note">${outcome.note}</p>
    ${ul(outcome.destinations.map((d) => gameCard(d.game, { reason: d.reason })))}
    <p class="route-reset">
      <button type="button" class="btn btn--ghost" data-route-reset>Show all destinations</button>
      <a class="btn btn--ghost" href="#directory">Browse all games</a>
    </p>`;
}
