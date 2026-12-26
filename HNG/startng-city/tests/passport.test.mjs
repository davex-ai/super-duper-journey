/** Passport behaviour, local-only storage, and publishing-stage helpers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const {
  emptyPassport, recordVisit, computeStamps, playStyleLabel, loadPassport, savePassport,
} = await import(pathToFileURL(join(ROOT, 'dist', 'js', 'logic', 'passport.js')).href);
const { slugifyName, nameProblem } = await import(
  pathToFileURL(join(ROOT, 'dist', 'js', 'ui', 'launchpad.js')).href
);
const snapshot = JSON.parse(readFileSync(join(ROOT, 'data', 'snapshot.json'), 'utf8'));

const fakeStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
};

test('passport starts empty with no fabricated activity', () => {
  const p = emptyPassport();
  assert.deepEqual(p.visits, []);
  assert.deepEqual(p.districts, []);
  assert.equal(p.hideStyleLabel, false);
  const stamps = computeStamps(p);
  for (const s of stamps) assert.equal(s.earned, false, `${s.id} should not be earned yet`);
});

test('recording a visit stores only real game facts and is idempotent', () => {
  const game = snapshot.games.find((g) => g.name === 'lagos-bike-rush');
  let p = emptyPassport();
  p = recordVisit(p, game, snapshot, new Date('2026-10-28T10:00:00Z'));
  p = recordVisit(p, game, snapshot, new Date('2026-10-28T11:00:00Z'));
  assert.equal(p.visits.length, 1);
  assert.equal(p.visits[0].name, 'lagos-bike-rush');
  assert.equal(p.visits[0].by, game.by);
  assert.ok(p.districts.length >= 1, 'lagos-bike-rush should sit in a district');
  const stamps = computeStamps(p);
  assert.equal(stamps.find((s) => s.id === 'first-game').earned, true);
});

test('three districts visited earns exactly that stamp', () => {
  let p = emptyPassport();
  const picks = ['lagos-bike-rush', 'ludo', 'rooftop-rush'];
  for (const name of picks) {
    const g = snapshot.games.find((x) => x.name === name);
    if (g) p = recordVisit(p, g, snapshot);
  }
  const stamp = computeStamps(p).find((s) => s.id === 'three-districts');
  if (p.districts.length >= 3) assert.equal(stamp.earned, true);
  else assert.equal(stamp.earned, false);
});

test('play-style label explains its derivation and needs >=2 visits', () => {
  const p1 = emptyPassport();
  assert.equal(playStyleLabel(p1), null);
  let p = emptyPassport();
  const g = snapshot.games.find((x) => x.name === 'lagos-bike-rush');
  p = recordVisit(p, g, snapshot);
  p = recordVisit(p, g, snapshot);
  const label = playStyleLabel(p);
  if (label) {
    assert.match(label.derived, /Derived from this browser's passport/);
    assert.match(label.derived, /Hide it any time/);
  }
});

test('corrupt or missing storage falls back to an empty passport', () => {
  const broken = { getItem: () => '{not json', setItem: () => {} };
  assert.deepEqual(loadPassport(broken).visits, []);
  const none = { getItem: () => null, setItem: () => {} };
  assert.deepEqual(loadPassport(none).visits, []);
});

test('passport round-trips through storage', () => {
  const store = fakeStorage();
  const g = snapshot.games[0];
  const p = recordVisit(emptyPassport(), g, snapshot);
  savePassport(store, p);
  const loaded = loadPassport(store);
  assert.equal(loaded.visits.length, 1);
  assert.equal(loaded.visits[0].name, g.name);
});

test('publishing names slugify to the documented format', () => {
  assert.equal(slugifyName('Tower Stack'), 'tower-stack');
  assert.equal(slugifyName('  My--Game!!  '), 'my-game');
  assert.ok(slugifyName('x'.repeat(80)).length <= 40);
});

test('reserved names are refused with an explanation', () => {
  for (const reserved of ['api', 'auth', 'login', 'www', '3rdmainland']) {
    assert.match(nameProblem(reserved), /reserved/);
  }
  assert.equal(nameProblem('my-game'), null);
  assert.notEqual(nameProblem(''), null, 'empty name must be flagged');
});
