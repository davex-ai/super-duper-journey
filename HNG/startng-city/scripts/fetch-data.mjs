#!/usr/bin/env node
/**
 * Fetch real start.ng data into data/snapshot.json.
 *
 * Sources (verified 2026-10-27 against the live product):
 *   - https://api.start.ng/games        -> full game list (public JSON)
 *   - https://start.ng/categories       -> official category slugs + counts
 *   - https://start.ng/categories/<slug>-> which games are in each category
 *   - https://start.ng/tournament       -> today's 5 tournament games (HTML)
 *   - https://start.ng/spotlight        -> today's daily challenge (HTML)
 *
 * Nothing here invents data. If a source cannot be fetched, the field is
 * saved as null and the UI shows an honest "offline" state.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA = join(ROOT, 'data');
const UA = { 'user-agent': 'startng-city/0.1 (+local prototype)'};

const GAME_SLUG_RE = /href="\/games\/([a-z0-9-]+)"/g;

async function get(url, type = 'text') {
  const res = await fetch(url, { headers: UA, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return type === 'json' ? res.json() : res.text();
}

async function tryGet(url, type = 'text') {
  try { return await get(url, type); } catch (err) {
    console.warn(`  ! ${url}: ${err.message}`);
    return null;
  }
}

function slugList(html) {
  if (html == null) return null;
  const out = new Set();
  for (const m of html.matchAll(GAME_SLUG_RE)) out.add(m[1]);
  return [...out].sort();
}

/** Pull visible text chunks out of a stripped HTML page. */
function textOf(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"')
    .split('\n').map((s) => s.trim()).filter(Boolean);
}

async function main() {
  await mkdir(DATA, { recursive: true });

  console.log('-> api.start.ng/games');
  const games = await get('https://api.start.ng/games', 'json');

  console.log('-> start.ng/categories');
  const categoriesHtml = await tryGet('https://start.ng/categories');
  const categories = [];
  if (categoriesHtml) {
    // Real markup: <a class="tag-tile" href="/categories/slug"><b>Label</b><span>38 games</span>
    const re = /href="\/categories\/([a-z0-9-]+)"[^>]*>\s*<b>([^<]+)<\/b>\s*<span>(\d+)\s*games/g;
    for (const m of categoriesHtml.matchAll(re)) {
      categories.push({ slug: m[1], label: m[2].trim(), count: Number(m[3]) });
    }
    if (categories.length === 0) {
      for (const m of categoriesHtml.matchAll(/href="\/categories\/([a-z0-9-]+)"/g)) {
        if (!categories.some((c) => c.slug === m[1])) {
          categories.push({ slug: m[1], label: m[1], count: null });
        }
      }
    }
  }

  console.log(`-> membership for ${categories.length} categories (all pages)`);
  const categoryGames = {};
  for (const cat of categories) {
    const members = new Set();
    for (let page = 1; page <= 10; page += 1) {
      const url = `https://start.ng/categories/${cat.slug}` + (page > 1 ? `?page=${page}` : '');
      const html = await tryGet(url);
      const slugs = slugList(html) ?? [];
      const before = members.size;
      for (const s of slugs) members.add(s);
      if (members.size === before) break; // no new games -> last page
    }
    categoryGames[cat.slug] = [...members].sort();
    console.log(`   ${cat.slug}: ${categoryGames[cat.slug].length} / ${cat.count ?? '?'}`);
  }

  console.log('-> start.ng/tournament');
  let tournament = null;
  const tHtml = await tryGet('https://start.ng/tournament');
  if (tHtml) {
    const slugs = slugList(tHtml) ?? [];
    // Only the tournament's own game links count (nav links point at /games too,
    // so intersect with the page's game-card anchors).
    const cards = [...tHtml.matchAll(/<article[\s\S]*?<\/article>/gi)]
      .map((b) => slugList(b[0]) ?? []).flat();
    const names = cards.length ? [...new Set(cards)] : slugs;
    const lines = textOf(tHtml);
    const endsIdx = lines.findIndex((l) => /^Ends at$/i.test(l));
    tournament = {
      games: [...new Set(names)].slice(0, 12),
      ends_at_label: endsIdx >= 0 ? lines.slice(endsIdx, endsIdx + 3).join(' ') : null,
      source: 'https://start.ng/tournament',
    };
  }

  console.log('-> start.ng/spotlight');
  let dailyChallenge = null;
  const sHtml = await tryGet('https://start.ng/spotlight');
  if (sHtml) {
    const lines = textOf(sHtml);
    const di = lines.findIndex((l) => /daily challenge/i.test(l));
    const header = di >= 0 ? lines[di] : null;
    const goal = lines.find((l) => /^(Reach|Score|Collect|Get|Climb|Survive|Hit|Finish|Beat|Grab|Catch)\b/.test(l));
    // The challenge's own game link sits next to its "Play now" anchor.
    const playHref = sHtml.match(/<a[^>]+href="\/games\/([a-z0-9-]+)"[^>]*>[^<]*Play now/i)?.[1]
      ?? sHtml.match(/href="\/games\/([a-z0-9-]+)"/)?.[1]
      ?? null;
    dailyChallenge = {
      label: header ? header.split('·')[0].trim() : 'Daily challenge',
      until_label: header && header.includes('·') ? header.split('·')[1].trim() : null,
      goal: goal ?? null,
      game: goal ? (goal.replace(/^(Reach|Score|Collect|Get|Climb|Survive|Hit|Finish|Beat|Grab|Catch)\s+\d+\s+in\s+/i, '') || null) : null,
      game_slug: goal ? playHref : null,
      source: 'https://start.ng/spotlight',
    };
  }

  const snapshot = {
    fetched_at: new Date().toISOString(),
    sources: {
      games: 'https://api.start.ng/games',
      categories: 'https://start.ng/categories',
      tournament: tournament ? 'https://start.ng/tournament' : null,
      spotlight: dailyChallenge ? 'https://start.ng/spotlight' : null,
    },
    games,
    categories,
    category_games: categoryGames,
    tournament,
    daily_challenge: dailyChallenge,
  };

  await writeFile(join(DATA, 'snapshot.json'), JSON.stringify(snapshot, null, 2));
  console.log(
    `-> data/snapshot.json: ${games.length} games, ${categories.length} categories, ` +
    `tournament=${tournament ? tournament.games.length + ' games' : 'unavailable'}, ` +
    `challenge=${dailyChallenge ? 'available' : 'unavailable'}`,
  );
}

main().catch((err) => { console.error(err); process.exit(1); });
