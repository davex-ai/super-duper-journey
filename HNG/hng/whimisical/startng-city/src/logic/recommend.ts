/**
 * Deterministic recommendation + route selection logic.
 * Rule-based and explainable: every result carries a reason and a basis.
 * No machine learning, no hidden profiling, no random ordering.
 */
import type {
  Destination,
  Game,
  Recommendation,
  RouteId,
  Snapshot,
} from '../types.js';
import {
  buildGameCategories,
  districtFor,
  isQuickGame,
  isNewThisWeek,
  isTournamentGame,
  stableSort,
} from './data.js';

export interface RouteOutcome {
  /** Destinations to show, in order. Empty when the route has no supported picks. */
  destinations: Destination[];
  /** Headline shown under the route buttons. */
  note: string;
  /** True when the route drives the user to the Launchpad instead of games. */
  redirectToLaunchpad?: boolean;
}

/** Reason builders — always say *why* with real, checkable facts. */
function whyQuick(cats: string[]): string {
  const bits = ['Because you asked for 2 minutes'];
  if (isQuickGame(cats)) bits.push('in the 5-minute fun category');
  else bits.push('a short-format stop from the quick-start tags');
  return bits.join(' · ');
}

function whyCompete(snapshot: Snapshot, game: Game): string {
  const bits = ['Because you asked to compete'];
  if (isTournamentGame(snapshot, game.name)) bits.push('in today’s tournament');
  else if (snapshot.daily_challenge?.game_slug === game.name) bits.push('today’s daily challenge');
  else if (game.leaderboard) bits.push('it has a start.ng leaderboard');
  else bits.push('a score-chasing game');
  return bits.join(' · ');
}

function whyStrange(game: Game, cats: string[]): string {
  const bits = ['Because you asked for strange'];
  if (isNewThisWeek(game)) bits.push('updated this week');
  if (cats.includes('horror-and-spooky')) bits.push('horror & spooky');
  else if (cats.includes('neon-and-cyberpunk')) bits.push('neon & cyberpunk');
  else if (cats.includes('space-and-sci-fi')) bits.push('space & sci-fi');
  else if (cats.includes('fantasy-and-magic')) bits.push('fantasy & magic');
  else if (cats.includes('ancient-ruins-and-treasure')) bits.push('ruins & treasure');
  else if (cats.includes('coding-and-tech')) bits.push('coding & tech');
  if (bits.length === 2) bits.push('a less-travelled corner of the directory');
  return bits.join(' · ');
}

/**
 * Route selection: filter the real game list by what the data supports.
 * Returns [] with an honest note when the data cannot support the route.
 */
export function selectRoute(snapshot: Snapshot, route: RouteId): RouteOutcome {
  const catsByGame = buildGameCategories(snapshot);
  const all = stableSort(snapshot.games);

  if (route === 'build') {
    return {
      destinations: [],
      note: 'The build route leads to the Launchpad: real publishing requirements, checks and the one-time approval gate.',
      redirectToLaunchpad: true,
    };
  }

  if (route === 'quick') {
    const picked = all.filter((g) => isQuickGame(catsByGame.get(g.name)));
    return {
      destinations: picked.slice(0, 6).map((game) => ({
        game,
        reason: whyQuick(catsByGame.get(game.name) ?? []),
      })),
      note: picked.length
        ? `Shortlist from the official “5-minute fun” category — ${picked.length} games match.`
        : 'No games are tagged for short sessions right now — showing the full directory instead.',
    };
  }

  if (route === 'compete') {
    const inTournament = snapshot.tournament
      ? snapshot.tournament.games
          .map((n) => all.find((g) => g.name === n))
          .filter((g): g is Game => Boolean(g))
      : [];
    const challengeGame = snapshot.daily_challenge?.game_slug
      ? all.find((g) => g.name === snapshot.daily_challenge?.game_slug)
      : undefined;
    const withLeaderboard = all.filter((g) => g.leaderboard && !inTournament.includes(g));
    const picked = [...inTournament];
    if (challengeGame && !picked.includes(challengeGame)) picked.push(challengeGame);
    picked.push(...withLeaderboard);
    return {
      destinations: picked.slice(0, 6).map((game) => ({
        game,
        reason: whyCompete(snapshot, game),
      })),
      note: snapshot.tournament
        ? `Today’s tournament has ${snapshot.tournament.games.length} games${snapshot.tournament.ends_at_label ? ` · ${snapshot.tournament.ends_at_label.toLowerCase()}` : ''}.`
        : 'Live tournament data is unavailable right now — showing games with start.ng leaderboards.',
    };
  }

  // route === 'strange': newly updated first, then odd-category games.
  const oddCats = new Set([
    'horror-and-spooky', 'neon-and-cyberpunk', 'space-and-sci-fi',
    'fantasy-and-magic', 'ancient-ruins-and-treasure', 'coding-and-tech',
  ]);
  const fresh = all.filter((g) => isNewThisWeek(g));
  const odd = all.filter((g) => (catsByGame.get(g.name) ?? []).some((c) => oddCats.has(c)));
  const seen = new Set<string>();
  const picked: Game[] = [];
  for (const g of [...fresh, ...odd]) {
    if (!seen.has(g.name)) { seen.add(g.name); picked.push(g); }
  }
  return {
    destinations: picked.slice(0, 6).map((game) => ({
      game,
      reason: whyStrange(game, catsByGame.get(game.name) ?? []),
    })),
    note: picked.length
      ? 'Picked from real signals only: recent updates and odd corners of the official categories.'
      : 'Nothing new or unusual is flagged in the data right now — showing the full directory instead.',
  };
}

export interface RecommendOptions {
  /** Exclude the game the player is currently looking at. */
  currentName?: string | null;
  /** Games already dismissed from the trail this session. */
  dismissed?: string[];
  now?: Date;
}

/**
 * Deterministic next-stop ranking:
 *   1. same category/tag as the current game
 *   2. same creator
 *   3. today's event (tournament or challenge)
 *   4. new this week
 *   5. discovery pick (intentional opposite: shares no category with current)
 *   6. fallback: a nearby stop from the directory
 * Ties break on plays desc, then name asc — stable across renders.
 */
export function recommendNext(
  snapshot: Snapshot,
  current: Game | null,
  opts: RecommendOptions = {},
): Recommendation | null {
  const catsByGame = buildGameCategories(snapshot);
  const exclude = new Set<string>([opts.currentName ?? '', ...(opts.dismissed ?? [])]);
  const pool = stableSort(snapshot.games).filter((g) => !exclude.has(g.name));
  if (pool.length === 0) return null;

  const currentCats = current ? new Set(catsByGame.get(current.name) ?? []) : new Set<string>();

  const first = (list: Game[]): Game | null => list[0] ?? null;

  if (current) {
    // 1. shared tag
    const byTag = pool.filter((g) =>
      (catsByGame.get(g.name) ?? []).some((c) => currentCats.has(c)),
    );
    const tag = first(byTag);
    if (tag) {
      const shared = (catsByGame.get(tag.name) ?? []).find((c) => currentCats.has(c));
      return {
        game: tag,
        reason: shared
          ? `Next stop: shares the “${shared.replace(/-/g, ' ')}” category with ${title(current.name)}.`
          : `Next stop: shares a category with ${title(current.name)}.`,
        basis: 'tag',
      };
    }
    // 2. same creator
    const byCreator = pool.filter((g) => g.by === current.by);
    const mate = first(byCreator);
    if (mate) {
      return {
        game: mate,
        reason: `Next stop: another game by ${current.by}, who made ${title(current.name)}.`,
        basis: 'creator',
      };
    }
  }

  // 3. today's event
  const eventNames = snapshot.tournament?.games ?? [];
  const event = pool.find((g) => eventNames.includes(g.name));
  if (event) {
    return {
      game: event,
      reason: 'Event: in today’s tournament on start.ng.',
      basis: 'event',
    };
  }
  const challenge = pool.find((g) => g.name === snapshot.daily_challenge?.game_slug);
  if (challenge) {
    return {
      game: challenge,
      reason: 'Event: today’s daily challenge game.',
      basis: 'event',
    };
  }

  // 4. new this week
  const now = opts.now ?? new Date();
  const fresh = pool.filter((g) => isNewThisWeek(g, now));
  const newest = first(fresh);
  if (newest) {
    return {
      game: newest,
      reason: 'Detour: updated this week by its creator.',
      basis: 'new',
    };
  }

  // 5. discovery: shares no category with the current game (the opposite choice)
  if (current) {
    const opposite = pool.filter((g) =>
      (catsByGame.get(g.name) ?? []).every((c) => !currentCats.has(c)),
    );
    const pick = first(opposite);
    if (pick) {
      return {
        game: pick,
        reason: 'Detour: the opposite choice — shares no category with your last stop.',
        basis: 'discovery',
      };
    }
  }

  // 6. honest fallback
  const fallback = pool[0]!;
  return {
    game: fallback,
    reason: 'A nearby stop from the directory.',
    basis: 'fallback',
  };
}

/**
 * A short chain for the Play Trail preview: current -> next -> detour -> event.
 * Purely presentational: it never claims a game was completed.
 */
export function playTrailChain(
  snapshot: Snapshot,
  current: Game | null,
  opts: RecommendOptions = {},
): Recommendation[] {
  const chain: Recommendation[] = [];
  const dismissed: string[] = [...(opts.dismissed ?? [])];

  const next = recommendNext(snapshot, current, { ...opts, dismissed });
  if (next) { chain.push(next); dismissed.push(next.game.name); }

  const detour = recommendNext(snapshot, current, { ...opts, dismissed });
  if (detour) chain.push({ ...detour, reason: detour.reason.replace(/^Next stop:/, 'Detour:') });

  const eventGame = (snapshot.tournament?.games ?? [])
    .map((n) => snapshot.games.find((g) => g.name === n))
    .find((g) => g && !dismissed.includes(g.name) && g.name !== current?.name);
  if (eventGame) {
    chain.push({
      game: eventGame,
      reason: 'Event: today’s tournament game.',
      basis: 'event',
    });
  }
  return chain;
}

function title(slug: string): string {
  return slug
    .split('-')
    .map((w) => (w ? w[0]!.toUpperCase() + w.slice(1) : w))
    .join(' ');
}

// Re-exported for tests: the same builder the routes use.
export { buildGameCategories, districtFor };
