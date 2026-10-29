/**
 * start.ng City — The City That Plays Back
 * Boot: load the snapshot, render every section, wire events.
 * Prototype note: this page is an experience layer; all game links, event
 * links and publishing links point at the real start.ng platform.
 */
import type { RouteId, Snapshot } from './types.js';
import { LINKS, formatFetchedAt, gameByName } from './logic/data.js';
import {
  loadPassport,
  recordVisit,
  savePassport,
  emptyPassport,
  type PassportState,
} from './logic/passport.js';
import { renderRouteChooser, renderDestinations } from './ui/gate.js';
import { renderEventStrip } from './ui/events.js';
import { renderMap, renderDistrictList, renderDistrictDetail, type MapState } from './ui/map.js';
import { renderTrail, renderNewInCity, renderGameRoutes, type TrailState } from './ui/trail.js';
import { renderLaunchpad, renderCheckReport, nameProblem, slugifyName, type LaunchpadState } from './ui/launchpad.js';
import { renderDirectoryControls, renderDirectoryResults, type DirectoryState } from './ui/directory.js';
import { renderPassport } from './ui/passport.js';
import { requireEl, esc } from './ui/dom.js';

interface AppState {
  snapshot: Snapshot | null;
  live: boolean;
  route: RouteId;
  map: MapState;
  trail: TrailState;
  directory: DirectoryState;
  launchpad: LaunchpadState;
  passport: PassportState;
}

const state: AppState = {
  snapshot: null,
  live: false,
  route: 'quick',
  map: { selected: null },
  trail: { currentName: null, dismissed: [], hidden: false },
  directory: { query: '', category: '', sort: 'plays', limit: 24 },
  launchpad: { repoUrl: '', name: '', check: { kind: 'idle' } },
  passport: loadPassport(window.localStorage),
};

/* ------------------------------- rendering ------------------------------ */

function renderAll(): void {
  const snap = state.snapshot;

  // Freshness line in the header
  const fresh = document.querySelector('[data-freshness]');
  if (fresh) {
    fresh.textContent = snap
      ? `${state.live ? 'Live games feed' : 'Saved directory'} · fetched ${formatFetchedAt(snap.fetched_at)}`
      : 'Directory unavailable';
  }

  if (!snap) {
    renderEventStrip(null);
    return;
  }

  renderEventStrip(snap, { live: state.live });
  renderRouteChooser(state);
  renderDestinations(snap, state);
  renderMap(snap, state.map);
  renderDistrictList(snap, state.map);
  renderDistrictDetail(snap, state.map);
  renderTrail(snap, state.trail);
  renderNewInCity(snap);
  renderGameRoutes(snap);
  renderLaunchpad(state.launchpad);
  renderDirectoryControls(snap, state.directory);
  renderDirectoryResults(snap, state.directory);
  renderPassport(state.passport, snap);
  updatePassportBadge();
}

function updatePassportBadge(): void {
  const badge = document.querySelector('[data-passport-count]');
  if (badge) {
    const n = state.passport.visits.length;
    badge.textContent = n === 0 ? 'Passport' : `Passport · ${n}`;
  }
}

/* -------------------------------- loading ------------------------------- */

async function loadSnapshot(): Promise<void> {
  const status = requireEl('load-status');
  status.textContent = 'Reading the city directory…';
  try {
    const saved = await fetch('./data/snapshot.json', { cache: 'no-cache' });
    if (!saved.ok) throw new Error(`snapshot HTTP ${saved.status}`);
    const snapshot = (await saved.json()) as Snapshot;

    // Try the live games feed; browsers may block it (api.start.ng sends no
    // CORS header for this origin). Fall back to the saved directory honestly.
    let live = false;
    try {
      const res = await fetch(LINKS.apiGames, { cache: 'no-cache' });
      if (res.ok) {
        const games = (await res.json()) as Snapshot['games'];
        if (Array.isArray(games) && games.length > 0) {
          snapshot.games = games;
          snapshot.fetched_at = new Date().toISOString();
          live = true;
        }
      }
    } catch { /* CORS or network — saved snapshot stays */ }

    state.snapshot = snapshot;
    state.live = live;
    status.textContent = '';
    status.hidden = true;
    renderAll();
    applyHash();
  } catch (err) {
    state.snapshot = null;
    status.hidden = false;
    status.innerHTML = `
      <div class="notice notice--warn" role="alert">
        <strong>Some city signs are offline.</strong> The saved directory could not be read
        (${esc(err instanceof Error ? err.message : 'unknown error')}).
        Everything still works on start.ng:
        <a href="${LINKS.games}" target="_blank" rel="noopener">all games ↗</a>,
        <a href="${LINKS.tournament}" target="_blank" rel="noopener">today’s tournament ↗</a>,
        <a href="${LINKS.hangout}" target="_blank" rel="noopener">the Hangout ↗</a>.
      </div>`;
    renderEventStrip(null);
  }
}

/* -------------------------------- actions ------------------------------- */

function setRoute(route: RouteId): void {
  state.route = route;
  renderRouteChooser(state);
  if (state.snapshot) renderDestinations(state.snapshot, state);
  if (route === 'build') {
    document.getElementById('launchpad')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('stage-prepare')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function selectDistrict(id: string): void {
  state.map.selected = state.map.selected === id ? null : id;
  if (!state.snapshot) return;
  const selected = state.map.selected;
  const arrived = renderMap(state.snapshot, state.map);
  renderDistrictList(state.snapshot, state.map);
  renderDistrictDetail(state.snapshot, state.map);
  if (!selected) return;

  // Take the reader to the games only once the danfo has parked on the district they picked.
  const reveal = (): void => {
    if (state.map.selected !== selected) return; // they picked something else meanwhile
    document.getElementById('district-detail-title')?.focus({ preventScroll: true });
    document.getElementById('district-detail')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };
  // If the map is not on screen (they used the plain list) nobody can watch the bus, so do not make them wait.
  const box = document.getElementById('map-board')?.getBoundingClientRect();
  const mapInView = !!box && box.bottom > 0 && box.top < window.innerHeight;
  if (mapInView) void arrived.then(reveal);
  else reveal();
}

function recordGameVisit(name: string): void {
  if (!state.snapshot) return;
  const game = gameByName(state.snapshot).get(name);
  if (!game) return;
  state.passport = recordVisit(state.passport, game, state.snapshot);
  savePassport(window.localStorage, state.passport);
  renderPassport(state.passport, state.snapshot);
  updatePassportBadge();
}

async function copyText(text: string, btn: HTMLElement): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    const old = btn.textContent;
    btn.textContent = 'Copied ✓';
    setTimeout(() => { btn.textContent = old; }, 1600);
  } catch {
    window.prompt('Copy this link:', text);
  }
}

/* ------------------------------- launchpad ------------------------------ */

async function runCheck(repoUrl: string): Promise<void> {
  state.launchpad.check = { kind: 'checking' };
  renderCheckReport(state.launchpad.check);
  try {
    const res = await fetch(LINKS.apiCheck, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ repo_url: repoUrl }),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.ok) {
      state.launchpad.check = {
        kind: 'report',
        ok: true,
        detail: typeof data.detail === 'string' ? data.detail : 'start.ng reports this repo would go live.',
        errors: [],
        warnings: Array.isArray(data.warnings) ? (data.warnings as { code?: string; message: string }[]) : [],
        raw: JSON.stringify(data),
      };
    } else if (res.status === 422) {
      state.launchpad.check = {
        kind: 'report',
        ok: false,
        detail: typeof data.detail === 'string' ? data.detail : 'start.ng found problems.',
        errors: Array.isArray(data.errors) ? (data.errors as { code?: string; message: string }[]) : [],
        warnings: Array.isArray(data.warnings) ? (data.warnings as { code?: string; message: string }[]) : [],
        raw: JSON.stringify(data),
      };
    } else {
      state.launchpad.check = {
        kind: 'error',
        message: `start.ng replied HTTP ${res.status}.`,
      };
    }
  } catch (err) {
    state.launchpad.check = {
      kind: 'blocked',
      message:
        'api.start.ng did not allow this page to read the response ' +
        `(no CORS header for this origin: ${err instanceof Error ? err.message : 'network error'}).`,
    };
  }
  renderCheckReport(state.launchpad.check);
}

async function runPublish(repoUrl: string, name: string): Promise<void> {
  state.launchpad.check = { kind: 'publishing' };
  renderCheckReport(state.launchpad.check);
  try {
    const body: Record<string, string> = { repo_url: repoUrl };
    if (name) body.name = slugifyName(name);
    const res = await fetch(LINKS.apiPublish, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (res.status === 202 && typeof data.approve_url === 'string') {
      state.launchpad.check = {
        kind: 'approve',
        approveUrl: data.approve_url,
        expiresAt: typeof data.expires_at === 'string' ? data.expires_at : null,
        name: typeof data.name === 'string' ? data.name : repoUrl,
        folder: typeof data.folder === 'string' ? data.folder : null,
        files: typeof data.files === 'number' ? data.files : null,
        size: typeof data.size_bytes === 'number' ? data.size_bytes : null,
        skipped: Array.isArray(data.skipped) ? (data.skipped as string[]) : [],
      };
    } else if (res.ok && typeof data.url === 'string') {
      state.launchpad.check = {
        kind: 'published',
        url: data.url,
        created: data.created !== false,
        folder: typeof data.folder === 'string' ? data.folder : null,
        files: typeof data.files === 'number' ? data.files : null,
        size: typeof data.size_bytes === 'number' ? data.size_bytes : null,
        skipped: Array.isArray(data.skipped) ? (data.skipped as string[]) : [],
      };
    } else {
      state.launchpad.check = {
        kind: 'error',
        message:
          typeof data.detail === 'string'
            ? data.detail
            : `start.ng replied HTTP ${res.status}. Nothing went live.`,
      };
    }
  } catch (err) {
    state.launchpad.check = {
      kind: 'blocked',
      message:
        'api.start.ng did not allow this page to read the response ' +
        `(no CORS header for this origin: ${err instanceof Error ? err.message : 'network error'}).`,
    };
  }
  renderCheckReport(state.launchpad.check);
}

/* ------------------------------ passport drawer ------------------------- */

let lastFocus: HTMLElement | null = null;

function openPassport(): void {
  const drawer = requireEl('passport-drawer');
  lastFocus = document.activeElement as HTMLElement | null;
  drawer.hidden = false;
  document.body.classList.add('drawer-open');
  renderPassport(state.passport, state.snapshot);
  requireEl('passport-close').focus();
}

function closePassport(): void {
  const drawer = requireEl('passport-drawer');
  drawer.hidden = true;
  document.body.classList.remove('drawer-open');
  lastFocus?.focus();
}

/* -------------------------------- wiring -------------------------------- */

function applyHash(): void {
  const hash = location.hash.replace(/^#/, '');
  if (hash.startsWith('route-')) {
    const id = hash.slice('route-'.length);
    document.getElementById(`route-${id}`)?.scrollIntoView({ behavior: 'smooth' });
  } else if (hash.startsWith('district-')) {
    const id = hash.slice('district-'.length);
    if (state.snapshot && !state.map.selected) {
      state.map.selected = id;
      renderMap(state.snapshot, state.map);
      renderDistrictList(state.snapshot, state.map);
      renderDistrictDetail(state.snapshot, state.map);
    }
    document.getElementById(`district-${id}`)?.scrollIntoView({ behavior: 'smooth' });
  }
}

function wire(): void {
  document.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement | null;
    if (!target) return;
    const hit = (sel: string): HTMLElement | null => target.closest(sel) as HTMLElement | null;

    const routeBtn = hit('[data-route]');
    if (routeBtn) { setRoute(routeBtn.dataset.route as RouteId); return; }

    if (hit('[data-route-reset]')) { setRoute('quick'); return; }

    const districtBtn = hit('[data-district]');
    if (districtBtn) {
      ev.preventDefault();
      selectDistrict(districtBtn.dataset.district!);
      return;
    }
    if (hit('[data-district-clear]')) { selectDistrict(state.map.selected!); return; }

    if (hit('[data-trail-hide]')) {
      state.trail.hidden = true;
      if (state.snapshot) renderTrail(state.snapshot, state.trail);
      return;
    }
    if (hit('[data-trail-show]')) {
      state.trail.hidden = false;
      if (state.snapshot) renderTrail(state.snapshot, state.trail);
      return;
    }

    const visit = hit('[data-visit]');
    if (visit) recordGameVisit(visit.dataset.visit!);

    const copy = hit('[data-copy]');
    if (copy) { void copyText(copy.dataset.copy!, copy); return; }

    const publish = hit('[data-launch-publish]');
    if (publish) {
      const nameInput = document.getElementById('launch-name') as HTMLInputElement | null;
      void runPublish(state.launchpad.repoUrl, nameInput?.value.trim() ?? '');
      return;
    }

    const sortBtn = hit('[data-sort]');
    if (sortBtn && state.snapshot) {
      state.directory.sort = sortBtn.dataset.sort as 'plays' | 'az';
      state.directory.limit = 24;
      renderDirectoryControls(state.snapshot, state.directory);
      renderDirectoryResults(state.snapshot, state.directory);
      return;
    }
    if (hit('[data-dir-more]') && state.snapshot) {
      state.directory.limit += 24;
      renderDirectoryResults(state.snapshot, state.directory);
      return;
    }
    if (hit('[data-dir-reset]') && state.snapshot) {
      state.directory = { query: '', category: '', sort: 'plays', limit: 24 };
      renderDirectoryControls(state.snapshot, state.directory);
      renderDirectoryResults(state.snapshot, state.directory);
      return;
    }

    if (hit('[data-passport-open]')) { openPassport(); return; }
    if (hit('[data-passport-close]')) { closePassport(); return; }
    if (hit('[data-passport-clear]')) {
      state.passport = emptyPassport();
      savePassport(window.localStorage, state.passport);
      if (state.snapshot) renderPassport(state.passport, state.snapshot);
      updatePassportBadge();
      return;
    }
    if (hit('[data-passport-hide-style]')) {
      state.passport = { ...state.passport, hideStyleLabel: true };
      savePassport(window.localStorage, state.passport);
      renderPassport(state.passport, state.snapshot);
      return;
    }
    if (hit('[data-passport-show-style]')) {
      state.passport = { ...state.passport, hideStyleLabel: false };
      savePassport(window.localStorage, state.passport);
      renderPassport(state.passport, state.snapshot);
      return;
    }
    if (target.id === 'passport-drawer') { closePassport(); }
  });

  document.addEventListener('input', (ev) => {
    const target = ev.target as HTMLElement;
    if (!state.snapshot) return;
    if (target.id === 'dir-search') {
      state.directory.query = (target as HTMLInputElement).value;
      state.directory.limit = 24;
      renderDirectoryResults(state.snapshot, state.directory);
    } else if (target.id === 'launch-name') {
      const input = target as HTMLInputElement;
      const preview = document.getElementById('name-preview');
      const problem = nameProblem(input.value);
      if (preview) {
        preview.textContent = `${slugifyName(input.value) || 'your-game'}.start.ng`;
        preview.classList.toggle('is-invalid', Boolean(problem));
      }
      const echo = document.getElementById('publish-name-echo');
      if (echo) echo.textContent = slugifyName(input.value) || 'your-game';
      state.launchpad.name = input.value;
    } else if (target.id === 'launch-repo') {
      state.launchpad.repoUrl = (target as HTMLInputElement).value;
    }
  });

  document.addEventListener('change', (ev) => {
    const target = ev.target as HTMLElement;
    if (!state.snapshot || target.id !== 'dir-category') return;
    state.directory.category = (target as HTMLSelectElement).value;
    state.directory.limit = 24;
    renderDirectoryResults(state.snapshot, state.directory);
  });

  document.addEventListener('submit', (ev) => {
    const form = ev.target as HTMLElement;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.matches('[data-launch-check]')) {
      ev.preventDefault();
      const input = form.querySelector('#launch-repo') as HTMLInputElement;
      const url = input.value.trim();
      if (!/^https:\/\/github\.com\/[^/]+\/[^/]+/.test(url)) {
        state.launchpad.check = {
          kind: 'error',
          message: 'Enter a public GitHub repository URL like https://github.com/you/your-game.',
        };
        renderCheckReport(state.launchpad.check);
        return;
      }
      void runCheck(url);
    }
  });

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !requireEl('passport-drawer').hidden) closePassport();
  });

  window.addEventListener('hashchange', applyHash);
}

/* --------------------------------- boot --------------------------------- */

function boot(): void {
  wireTheme();
  wire();
  void loadSnapshot();
}

function wireTheme(): void {
  const KEY = 'startng-city.theme';
  const saved = window.localStorage.getItem(KEY);
  if (saved === 'dark' || saved === 'light') {
    document.documentElement.dataset.theme = saved;
  }
  const btn = document.querySelector('[data-theme-toggle]');
  const sync = () => {
    const dark = document.documentElement.dataset.theme === 'dark';
    if (btn) {
      btn.textContent = dark ? 'Light' : 'Dark';
      btn.setAttribute('aria-pressed', String(dark));
    }
  };
  sync();
  btn?.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem(KEY, next);
    sync();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
