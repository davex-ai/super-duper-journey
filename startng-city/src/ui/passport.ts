/** City Passport drawer — local-only record of this browser's visits. */
import type { Snapshot } from '../types.js';
import { LINKS, formatDate } from '../logic/data.js';
import {
  computeStamps,
  playStyleLabel,
  type PassportState,
} from '../logic/passport.js';
import { esc, requireEl } from './dom.js';

export function renderPassport(state: PassportState, snapshot: Snapshot | null): void {
  const node = requireEl('passport-body');
  const visits = [...state.visits].reverse();

  if (visits.length === 0) {
    node.innerHTML = `
      <p class="empty">Nothing here yet. Play a game and your first stamp will land here.</p>
      <p class="muted">It only records games you open from this City, in this browser only.
        Nothing is uploaded, and no account is needed.</p>`;
    return;
  }

  const stamps = computeStamps(state);
  const style = playStyleLabel(state);
  const creators = new Set(visits.map((v) => v.by)).size;

  node.innerHTML = `
    <dl class="passport-stats">
      <div><dt>Games visited</dt><dd>${visits.length}</dd></div>
      <div><dt>Districts</dt><dd>${state.districts.length}</dd></div>
      <div><dt>Creator signatures</dt><dd>${creators}</dd></div>
    </dl>

    ${style && !state.hideStyleLabel ? `
      <div class="style-label">
        <p class="style-label__tag">${esc(style.label)}</p>
        <p class="style-label__how">${esc(style.derived)}</p>
        <button type="button" class="btn btn--ghost" data-passport-hide-style>Hide this label</button>
      </div>` : ''}
    ${style && state.hideStyleLabel ? `
      <p class="muted">Play-style label hidden.
        <button type="button" class="linklike" data-passport-show-style>Show it again</button></p>` : ''}

    <h3 class="passport-h">Stamps</h3>
    <ul class="stamps">
      ${stamps.map((s) => `
        <li class="stamp${s.earned ? ' is-earned' : ''}">
          <span class="stamp__mark" aria-hidden="true">${s.earned ? '✓' : '·'}</span>
          <span class="stamp__label">${esc(s.label)}${s.earned ? '' : ' <span class="sr-only">(not earned yet)</span>'}</span>
          <span class="stamp__how">${esc(s.how)}</span>
        </li>`).join('')}
    </ul>
    <p class="muted">Stamps are memory cues — no points, no ranking, nothing to unlock.</p>

    <h3 class="passport-h">Places visited</h3>
    <ul class="visits">
      ${visits.map((v) => {
        const g = snapshot?.games.find((x) => x.name === v.name);
        const url = g?.url ?? `https://start.ng/games/${v.name}`;
        return `
        <li>
          <a href="${esc(url)}" target="_blank" rel="noopener">${esc(v.name)}</a>
          <span class="muted">by ${esc(v.by)}${v.district ? ` · ${esc(v.district.replace(/-/g, ' '))}` : ''}</span>
          <time datetime="${esc(v.at)}">${esc(formatDate(v.at) ?? '')}</time>
        </li>`;
      }).join('')}
    </ul>

    <p class="passport-actions">
      <button type="button" class="btn btn--ghost" data-passport-clear>Clear this passport</button>
      <a class="btn btn--ghost" href="${LINKS.games}" target="_blank" rel="noopener">Keep exploring ↗</a>
    </p>
    <p class="muted">Stored in this browser only (localStorage). Clearing it removes everything.</p>`;
}
