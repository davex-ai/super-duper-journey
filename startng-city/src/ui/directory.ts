/** Full Directory: search, real category filter, A–Z fallback list. */
import type { Snapshot } from '../types.js';
import { LINKS, buildGameCategories } from '../logic/data.js';
import { esc, gameCard, requireEl, ul } from './dom.js';

export interface DirectoryState {
  query: string;
  category: string; // '' = all
  sort: 'plays' | 'az';
  limit: number;
}

const PAGE = 24;

export function renderDirectoryControls(snapshot: Snapshot, state: DirectoryState): void {
  const node = requireEl('directory-controls');
  node.innerHTML = `
    <div class="field">
      <label for="dir-search">Search games or creators</label>
      <input id="dir-search" type="search" placeholder="e.g. danfo, jollof, Hamzat" value="${esc(state.query)}" autocomplete="off">
    </div>
    <div class="field">
      <label for="dir-category">Category</label>
      <select id="dir-category">
        <option value=""${state.category === '' ? ' selected' : ''}>All categories (${snapshot.games.length})</option>
        ${snapshot.categories.map((c) => `
          <option value="${esc(c.slug)}"${state.category === c.slug ? ' selected' : ''}>${esc(c.label)} (${c.count ?? '?'})</option>`).join('')}
      </select>
    </div>
    <div class="field">
      <span class="field-label" id="dir-sort-label">Sort</span>
      <div class="segmented" role="group" aria-labelledby="dir-sort-label">
        <button type="button" class="seg" data-sort="plays" aria-pressed="${state.sort === 'plays'}">Most played</button>
        <button type="button" class="seg" data-sort="az" aria-pressed="${state.sort === 'az'}">A–Z</button>
      </div>
    </div>
    <p class="field"><a class="btn btn--ghost" href="${LINKS.games}" target="_blank" rel="noopener">Official full list on start.ng ↗</a></p>`;
}

function filtered(snapshot: Snapshot, state: DirectoryState) {
  const catsByGame = buildGameCategories(snapshot);
  const q = state.query.trim().toLowerCase();
  let list = snapshot.games.filter((g) => {
    if (state.category && !(catsByGame.get(g.name) ?? []).includes(state.category)) return false;
    if (!q) return true;
    return (
      g.name.toLowerCase().includes(q) ||
      g.by.toLowerCase().includes(q) ||
      (g.description ?? '').toLowerCase().includes(q)
    );
  });
  list = state.sort === 'az'
    ? [...list].sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    : [...list].sort((a, b) => (b.plays !== a.plays ? b.plays - a.plays : a.name < b.name ? -1 : 1));
  return list;
}

export function renderDirectoryResults(snapshot: Snapshot, state: DirectoryState): void {
  const node = requireEl('directory-results');
  const list = filtered(snapshot, state);
  const shown = list.slice(0, state.limit);

  if (list.length === 0) {
    node.innerHTML = `
      <p class="empty" role="status">No games match “${esc(state.query)}”${state.category ? ' in that category' : ''}.
      Try a shorter word, or <button type="button" class="linklike" data-dir-reset>reset the filters</button>.</p>`;
    return;
  }

  node.innerHTML = `
    <p class="result-count" role="status">${list.length} game${list.length === 1 ? '' : 's'}${
      state.query ? ` matching “${esc(state.query)}”` : ''
    }${state.category ? ' in this category' : ''}</p>
    ${ul(shown.map((g) => gameCard(g)))}
    ${shown.length < list.length
      ? `<p><button type="button" class="btn btn--ghost" data-dir-more>Show ${Math.min(PAGE, list.length - shown.length)} more</button></p>`
      : `<p class="muted">That’s every match — end of the list.</p>`}`;
}

export { PAGE as DIRECTORY_PAGE };
