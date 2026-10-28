/** Live Event Strip: today's tournament + daily challenge, from real sources. */
import type { Snapshot } from '../types.js';
import { LINKS } from '../logic/data.js';
import { esc, requireEl } from './dom.js';

export function renderEventStrip(snapshot: Snapshot | null, opts: { live: boolean } = { live: false }): void {
  const node = requireEl('event-strip');

  if (!snapshot) {
    node.innerHTML = `
      <div class="notice notice--warn" role="status">
        <strong>Some city signs are offline.</strong> Showing the latest saved directory.
        <a href="${LINKS.tournament}" target="_blank" rel="noopener">See today’s tournament on start.ng ↗</a>
      </div>`;
    return;
  }

  const t = snapshot.tournament;
  const c = snapshot.daily_challenge;
  const freshness = opts.live
    ? 'Live from start.ng'
    : 'Saved directory — fetched from start.ng';

  const tournamentCard = t
    ? `
    <article class="ticket">
      <header class="ticket__head">
        <span class="ticket__kicker">Today’s tournament</span>
        <span class="ticket__freshness" title="${esc(snapshot.fetched_at)}">${esc(freshness)}</span>
      </header>
      <h3 class="ticket__title">${t.games.length} games · 24 hours · one winner</h3>
      <p class="ticket__meta">${esc(t.ends_at_label ?? 'Ends at 18:00 Nigeria time.')}</p>
      <ul class="ticket__games">
        ${t.games.map((name) => `
          <li><a href="https://start.ng/games/${esc(name)}" target="_blank" rel="noopener">${esc(name.replace(/-/g, ' '))}</a></li>`).join('')}
      </ul>
      <p class="ticket__actions">
        <a class="btn btn--play" href="${LINKS.tournament}" target="_blank" rel="noopener">Enter the tournament ↗</a>
        <a class="btn btn--ghost" href="${LINKS.leaderboard}" target="_blank" rel="noopener">Leaderboard ↗</a>
      </p>
    </article>`
    : `
    <article class="ticket ticket--muted">
      <header class="ticket__head"><span class="ticket__kicker">Today’s tournament</span></header>
      <p class="ticket__meta">Live tournament data is unavailable right now.
        <a href="${LINKS.tournament}" target="_blank" rel="noopener">Check it on start.ng ↗</a></p>
    </article>`;

  const challengeCard = c
    ? `
    <article class="ticket ticket--challenge">
      <header class="ticket__head">
        <span class="ticket__kicker">${esc(c.label)}</span>
        <span class="ticket__freshness">${esc(freshness)}</span>
      </header>
      <h3 class="ticket__title">${esc(c.goal ?? 'Today’s challenge')}</h3>
      <p class="ticket__meta">${esc(c.until_label ?? '')}</p>
      <p class="ticket__actions">
        ${c.game_slug
          ? `<a class="btn btn--play" href="https://start.ng/games/${esc(c.game_slug)}" target="_blank" rel="noopener" data-visit="${esc(c.game_slug)}">Play the challenge ↗</a>`
          : ''}
        <a class="btn btn--ghost" href="${LINKS.spotlight}" target="_blank" rel="noopener">Spotlight ↗</a>
      </p>
    </article>`
    : `
    <article class="ticket ticket--muted">
      <header class="ticket__head"><span class="ticket__kicker">Daily challenge</span></header>
      <p class="ticket__meta">No challenge is published right now.
        <a href="${LINKS.spotlight}" target="_blank" rel="noopener">Check Spotlight ↗</a></p>
    </article>`;

  node.innerHTML = `<div class="ticket-grid">${tournamentCard}${challengeCard}</div>
    <p class="strip-freshness">Data source: <a href="https://start.ng/tournament" target="_blank" rel="noopener">start.ng/tournament</a> and <a href="${LINKS.spotlight}" target="_blank" rel="noopener">start.ng/spotlight</a> · snapshot ${esc(snapshot.fetched_at)}</p>`;
}
