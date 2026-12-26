/**
 * Data helpers: everything the UI needs derived from the real start.ng snapshot.
 * No invented fields — only what api.start.ng and start.ng expose.
 */
import type { District, Game, Snapshot } from '../types.js';

export const LINKS = {
  home: 'https://start.ng/',
  games: 'https://start.ng/games',
  categories: 'https://start.ng/categories',
  category: (slug: string) => `https://start.ng/categories/${slug}`,
  gamePage: (name: string) => `https://start.ng/games/${name}`,
  tournament: 'https://start.ng/tournament',
  leaderboard: 'https://start.ng/leaderboard',
  spotlight: 'https://start.ng/spotlight',
  hangout: 'https://start.ng/hangout',
  docs: 'https://start.ng/docs',
  docsMd: 'https://start.ng/docs.md',
  about: 'https://start.ng/about',
  shop: 'https://start.ng/shop',
  creators: 'https://start.ng/creators',
  apiGames: 'https://api.start.ng/games',
  apiCheck: 'https://api.start.ng/games/check',
  apiPublish: 'https://api.start.ng/games/publish',
} as const;

/** Presentation districts. A game joins a district only via a real category it is in. */
export const DISTRICTS: District[] = [
  {
    id: 'junction',
    name: 'The Junction',
    blurb: 'Quick, familiar stops you can ride between in a few minutes.',
    categories: ['five-minute-fun', 'board-and-card', 'two-player-classics', 'with-friends'],
  },
  {
    id: 'night-market',
    name: 'The Night Market',
    blurb: 'Streets, food, markets and local stories — games tagged for Lagos and Naija life.',
    categories: ['nigerian-themed', 'lagos', 'markets-and-street-life', 'food-and-cooking'],
  },
  {
    id: 'arena',
    name: 'The Arena',
    blurb: 'Score chasing, racing and today’s tournament games.',
    categories: [
      'racing-and-driving',
      'shooting-and-action',
      'football-and-sports',
      'endless-runners',
      'coin-collecting',
      'survival',
    ],
  },
  {
    id: 'oddments',
    name: 'The Oddments',
    blurb: 'Experiments, spooky corners and new releases from the workshop shelf.',
    categories: [
      'horror-and-spooky',
      'neon-and-cyberpunk',
      'space-and-sci-fi',
      'fantasy-and-magic',
      'ancient-ruins-and-treasure',
      'coding-and-tech',
    ],
  },
  {
    id: 'story-row',
    name: 'The Story Row',
    blurb: 'Slower, brainy and narrative games when you want to sit with one.',
    categories: [
      'brainy-games',
      'words-and-reading',
      'educational',
      'simulation-and-management',
      'platformers',
      'cosy-and-relaxing',
    ],
  },
  {
    id: 'workshop',
    name: 'The Workshop',
    blurb: 'Where games get built: publishing requirements, checks and the approval gate.',
    categories: [],
    linkTo: { label: 'Open the Launchpad', url: LINKS.docs },
  },
  {
    id: 'hangout',
    name: 'The Hangout',
    blurb: 'The existing start.ng multiplayer park — walk around as your character.',
    categories: [],
    linkTo: { label: 'Enter the Hangout', url: LINKS.hangout },
  },
];

/** Invert category_members into game -> category slugs. */
export function buildGameCategories(snapshot: Snapshot): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const [slug, members] of Object.entries(snapshot.category_games)) {
    for (const name of members) {
      const list = map.get(name);
      if (list) list.push(slug);
      else map.set(name, [slug]);
    }
  }
  for (const list of map.values()) list.sort();
  return map;
}

export function categoryLabel(snapshot: Snapshot, slug: string): string {
  return snapshot.categories.find((c) => c.slug === slug)?.label ?? slug;
}

export function gameByName(snapshot: Snapshot): Map<string, Game> {
  return new Map(snapshot.games.map((g) => [g.name, g]));
}

/**
 * First district (in DISTRICTS order) that contains a category the game is in.
 * Games with no matching category belong to no district — we never force one.
 */
export function districtFor(cats: string[] | undefined): District['id'] | null {
  if (!cats || cats.length === 0) return null;
  for (const d of DISTRICTS) {
    if (d.categories.length === 0) continue;
    if (d.categories.some((c) => cats.includes(c))) return d.id;
  }
  return null;
}

/** Deterministic ordering: plays desc, then name asc. Stable across renders. */
export function stableSort(games: Game[]): Game[] {
  return [...games].sort((a, b) => {
    if (b.plays !== a.plays) return b.plays - a.plays;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
}

/** All games of a district (by real category membership), deterministically ordered. */
export function districtGames(snapshot: Snapshot, district: District): Game[] {
  const cats = buildGameCategories(snapshot);
  const wanted = new Set<string>();
  for (const slug of district.categories) {
    for (const name of snapshot.category_games[slug] ?? []) wanted.add(name);
  }
  const games = snapshot.games.filter((g) => wanted.has(g.name) && districtFor(cats.get(g.name)) === district.id);
  return stableSort(games);
}

export function isTournamentGame(snapshot: Snapshot, name: string): boolean {
  return (snapshot.tournament?.games ?? []).includes(name);
}

/** "Quick" only from real data: the official 5-minute fun category. */
export function isQuickGame(cats: string[] | undefined): boolean {
  return (cats ?? []).includes('five-minute-fun');
}

/** True when the game was updated in the last 7 days (real updated_at). */
export function isNewThisWeek(game: Game, now: Date = new Date()): boolean {
  const t = Date.parse(game.updated_at);
  if (Number.isNaN(t)) return false;
  return now.getTime() - t < 7 * 24 * 60 * 60 * 1000;
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  return new Date(t).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatFetchedAt(iso: string): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  return new Date(t).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

/** Districts a game belongs to (can be more than one for the passport). */
export function districtsForGame(cats: string[] | undefined): District['id'][] {
  const out: District['id'][] = [];
  for (const d of DISTRICTS) {
    if (d.categories.length === 0) continue;
    if ((cats ?? []).some((c) => d.categories.includes(c))) out.push(d.id);
  }
  return out;
}

export function districtName(id: string): string {
  return DISTRICTS.find((d) => d.id === id)?.name ?? id;
}
