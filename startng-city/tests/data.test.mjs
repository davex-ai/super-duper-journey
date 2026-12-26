/** Data honesty: snapshot shape, freshness labels, no invented fields. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const snapshot = JSON.parse(readFileSync(join(ROOT, 'data', 'snapshot.json'), 'utf8'));
const { formatFetchedAt, LINKS, DISTRICTS, districtGames, isNewThisWeek } = await import(
  pathToFileURL(join(ROOT, 'dist', 'js', 'logic', 'data.js')).href
);

test('snapshot carries its fetch time and its sources', () => {
  assert.ok(snapshot.fetched_at, 'fetched_at missing');
  assert.equal(typeof formatFetchedAt(snapshot.fetched_at), 'string');
  assert.ok(snapshot.sources.games.includes('api.start.ng'));
});

test('every game has only real API fields', () => {
  assert.ok(snapshot.games.length > 0);
  const allowed = new Set([
    'name', 'url', 'repo_url', 'by', 'updated_at', 'cover_url', 'description',
    'update_problem', 'checked_at', 'live_commit', 'updates_paused_until',
    'leaderboard', 'plays', 'hidden',
  ]);
  for (const g of snapshot.games) {
    for (const key of Object.keys(g)) assert.ok(allowed.has(key), `unexpected field ${key}`);
    assert.match(g.url, /^https:\/\/[a-z0-9-]+\.start\.ng/);
    assert.equal(typeof g.plays, 'number');
  }
});

test('tournament and challenge reference games that exist', () => {
  const names = new Set(snapshot.games.map((g) => g.name));
  for (const t of snapshot.tournament.games) assert.ok(names.has(t), `unknown tournament game ${t}`);
  if (snapshot.daily_challenge?.game_slug) {
    assert.ok(names.has(snapshot.daily_challenge.game_slug), 'challenge game missing');
  }
});

test('category counts come from start.ng, membership is consistent', () => {
  for (const [slug, members] of Object.entries(snapshot.category_games)) {
    const meta = snapshot.categories.find((c) => c.slug === slug);
    assert.ok(meta, `missing category meta for ${slug}`);
    for (const name of members) {
      assert.ok(snapshot.games.some((g) => g.name === name), `${name} not a real game`);
    }
  }
});

test('districts never claim games the data does not place there', () => {
  for (const d of DISTRICTS) {
    if (d.linkTo) continue;
    const games = districtGames(snapshot, d);
    assert.ok(Array.isArray(games));
    for (const g of games) assert.ok(snapshot.games.some((x) => x.name === g.name));
    // deterministic order
    assert.deepEqual(
      games.map((g) => g.name),
      districtGames(snapshot, d).map((g) => g.name),
    );
  }
});

test('new-this-week uses only the real updated_at timestamp', () => {
  const future = { updated_at: new Date().toISOString() };
  const old = { updated_at: '2020-01-01T00:00:00Z' };
  const bad = { updated_at: 'not-a-date' };
  assert.equal(isNewThisWeek(future), true);
  assert.equal(isNewThisWeek(old), false);
  assert.equal(isNewThisWeek(bad), false);
});

test('real platform links are the canonical start.ng addresses', () => {
  assert.equal(LINKS.games, 'https://start.ng/games');
  assert.equal(LINKS.tournament, 'https://start.ng/tournament');
  assert.equal(LINKS.hangout, 'https://start.ng/hangout');
  assert.equal(LINKS.apiCheck, 'https://api.start.ng/games/check');
});
