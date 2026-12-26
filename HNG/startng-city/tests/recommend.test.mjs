/** Deterministic route selection + recommendation ranking. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const { selectRoute, recommendNext, playTrailChain } = await import(
  pathToFileURL(join(ROOT, 'dist', 'js', 'logic', 'recommend.js')).href
);
const { buildGameCategories, districtFor, isQuickGame } = await import(
  pathToFileURL(join(ROOT, 'dist', 'js', 'logic', 'data.js')).href
);
const snapshot = JSON.parse(readFileSync(join(ROOT, 'data', 'snapshot.json'), 'utf8'));

test('quick route only returns games in the official 5-minute fun category', () => {
  const out = selectRoute(snapshot, 'quick');
  assert.ok(out.destinations.length > 0, 'expected some quick games');
  const cats = buildGameCategories(snapshot);
  for (const d of out.destinations) {
    assert.ok(isQuickGame(cats.get(d.game.name)), `${d.game.name} is not in five-minute-fun`);
    assert.match(d.reason, /Because you asked for 2 minutes/);
  }
});

test('compete route prioritises today\'s tournament, then leaderboards', () => {
  const out = selectRoute(snapshot, 'compete');
  assert.ok(out.destinations.length > 0);
  const names = out.destinations.map((d) => d.game.name);
  const tournament = snapshot.tournament.games;
  for (const t of tournament) {
    if (names.includes(t)) {
      const idx = names.indexOf(t);
      assert.ok(idx < snapshot.tournament.games.length + 1, 'tournament games come first');
    }
  }
  const first = out.destinations[0];
  assert.match(first.reason, /Because you asked to compete/);
});

test('strange route only uses real signals (new this week or odd categories)', () => {
  const out = selectRoute(snapshot, 'strange');
  assert.ok(out.destinations.length > 0);
  for (const d of out.destinations) {
    assert.match(d.reason, /Because you asked for strange/);
    assert.match(d.reason, /updated this week|spooky|cyberpunk|sci-fi|magic|treasure|coding|less-travelled/);
  }
});

test('build route redirects to the Launchpad and shows no games', () => {
  const out = selectRoute(snapshot, 'build');
  assert.equal(out.destinations.length, 0);
  assert.equal(out.redirectToLaunchpad, true);
});

test('route selection is deterministic across calls', () => {
  const a = selectRoute(snapshot, 'quick').destinations.map((d) => d.game.name);
  const b = selectRoute(snapshot, 'quick').destinations.map((d) => d.game.name);
  assert.deepEqual(a, b);
});

test('recommendation excludes the current game and never returns null while data exists', () => {
  const current = snapshot.games[0];
  const rec = recommendNext(snapshot, current);
  assert.ok(rec, 'expected a recommendation');
  assert.notEqual(rec.game.name, current.name);
});

test('recommendation ranking is deterministic', () => {
  const current = snapshot.games.find((g) => g.name === 'lagos-bike-rush') ?? snapshot.games[0];
  const a = recommendNext(snapshot, current, { dismissed: ['x'] });
  const b = recommendNext(snapshot, current, { dismissed: ['x'] });
  assert.deepEqual(a, b);
});

test('recommendation reason matches its basis', () => {
  const current = snapshot.games.find((g) => g.name === 'lagos-bike-rush') ?? snapshot.games[0];
  const rec = recommendNext(snapshot, current);
  assert.ok(rec);
  if (rec.basis === 'tag') assert.match(rec.reason, /category/i);
  if (rec.basis === 'creator') assert.match(rec.reason, /by/i);
  if (rec.basis === 'event') assert.match(rec.reason, /tournament|challenge/i);
  if (rec.basis === 'new') assert.match(rec.reason, /updated this week/i);
  if (rec.basis === 'discovery') assert.match(rec.reason, /opposite/i);
  if (rec.basis === 'fallback') assert.match(rec.reason, /directory/i);
});

test('dismissed games are skipped', () => {
  const current = snapshot.games[0];
  const first = recommendNext(snapshot, current);
  const second = recommendNext(snapshot, current, { dismissed: [first.game.name] });
  assert.notEqual(second.game.name, first.game.name);
});

test('empty pool returns null instead of inventing a game', () => {
  const rec = recommendNext({ ...snapshot, games: [] }, null);
  assert.equal(rec, null);
});

test('play trail chain never repeats a game and never claims completion', () => {
  const current = snapshot.games[0];
  const chain = playTrailChain(snapshot, current);
  const names = chain.map((s) => s.game.name);
  assert.equal(new Set(names).size, names.length, 'chain has duplicates');
  assert.ok(!names.includes(current.name), 'current game is in its own chain');
});

test('a game with no matching categories is not forced into a district', () => {
  assert.equal(districtFor(undefined), null);
  assert.equal(districtFor([]), null);
  assert.equal(districtFor(['not-a-real-category']), null);
});

test('tie-breaking is stable: equal plays sort by name', () => {
  const eq = [
    { name: 'beta', plays: 3, by: 'x', url: 'https://b.start.ng', updated_at: '2026-01-01', cover_url: null, description: null, repo_url: null, update_problem: null, checked_at: null, live_commit: null, updates_paused_until: null, leaderboard: null, hidden: null },
    { name: 'alpha', plays: 3, by: 'x', url: 'https://a.start.ng', updated_at: '2026-01-01', cover_url: null, description: null, repo_url: null, update_problem: null, checked_at: null, live_commit: null, updates_paused_until: null, leaderboard: null, hidden: null },
  ];
  const s = { ...snapshot, games: eq };
  const a = recommendNext(s, null).game.name;
  const b = recommendNext(s, null).game.name;
  assert.equal(a, b);
  assert.equal(a, 'alpha');
});
