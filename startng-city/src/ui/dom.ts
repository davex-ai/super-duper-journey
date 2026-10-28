/** Tiny DOM helpers — no framework, no dependencies. */
import type { Game } from '../types.js';

export function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function el(id: string): HTMLElement | null {
  return document.getElementById(id);
}

export function requireEl(id: string): HTMLElement {
  const node = el(id);
  if (!node) throw new Error(`missing #${id}`);
  return node;
}

/** Title-case a slug for display. */
export function titleCase(slug: string): string {
  return slug.split('-').map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w)).join(' ');
}

/**
 * A game destination card: storefront-sign style, real links only.
 * Cover images lazy-load and have stable dimensions to avoid layout shift.
 */
export function gameCard(game: Game, opts: { reason?: string; headingLevel?: number } = {}): string {
  const h = opts.headingLevel ?? 3;
  const cover = game.cover_url
    ? `<img class="card-cover" src="${esc(game.cover_url)}" alt="" width="160" height="100" loading="lazy" decoding="async">`
    : `<span class="card-cover card-cover--letter" aria-hidden="true">${esc(game.name.charAt(0).toUpperCase())}</span>`;
  const reason = opts.reason
    ? `<p class="card-reason">${esc(opts.reason)}</p>`
    : '';
  const desc = game.description
    ? `<p class="card-desc">${esc(game.description)}</p>`
    : '';
  return `
  <article class="card">
    <div class="card-media">${cover}</div>
    <div class="card-body">
      <h${h} class="card-title"><a class="card-title-link" href="${esc(game.url)}" target="_blank" rel="noopener">${esc(game.name)}</a></h${h}>
      <p class="card-by">by ${esc(game.by)}</p>
      ${desc}
      ${reason}
      <p class="card-actions">
        <a class="btn btn--play" href="${esc(game.url)}" target="_blank" rel="noopener" data-visit="${esc(game.name)}">Play<span class="sr-only"> ${esc(game.name)} at ${esc(new URL(game.url).host)}</span> ↗</a>
        <a class="btn btn--ghost" href="https://start.ng/games/${esc(game.name)}" target="_blank" rel="noopener">Game page</a>
      </p>
    </div>
  </article>`;
}

export function cardList(games: string): string {
  return `<ul class="card-list">${games}</ul>`;
}

/** Wrap items as an accessible <ul>. */
export function ul(items: string[], className = 'card-list'): string {
  if (items.length === 0) return '';
  return `<ul class="${className}">${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
}
