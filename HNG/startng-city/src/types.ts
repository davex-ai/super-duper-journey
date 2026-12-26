/** Shared types for start.ng City. Domain data mirrors the live start.ng API. */

/** One game exactly as returned by https://api.start.ng/games */
export interface Game {
  name: string;
  url: string;
  repo_url: string | null;
  by: string;
  updated_at: string;
  cover_url: string | null;
  description: string | null;
  update_problem: string | null;
  checked_at: string | null;
  live_commit: string | null;
  updates_paused_until: string | null;
  leaderboard: string | null;
  plays: number;
  hidden: string | null;
}

export interface Category {
  slug: string;
  label: string;
  count: number | null;
}

export interface TournamentData {
  games: string[];
  ends_at_label: string | null;
  source: string;
}

export interface DailyChallenge {
  label: string;
  until_label: string | null;
  goal: string | null;
  game: string | null;
  game_slug: string | null;
  source: string;
}

export interface Snapshot {
  fetched_at: string;
  sources: Record<string, string | null>;
  games: Game[];
  categories: Category[];
  category_games: Record<string, string[]>;
  tournament: TournamentData | null;
  daily_challenge: DailyChallenge | null;
}

/** The four City Gate routes. Explicit user preferences, never hidden profiling. */
export type RouteId = 'quick' | 'compete' | 'strange' | 'build';

export type Basis = 'tag' | 'creator' | 'event' | 'new' | 'discovery' | 'fallback';

export interface Recommendation {
  game: Game;
  reason: string;
  basis: Basis;
}

/** A game shown as a route/map destination, with an honest explanation. */
export interface Destination {
  game: Game;
  reason: string;
}

export type DistrictId =
  | 'junction'
  | 'night-market'
  | 'arena'
  | 'oddments'
  | 'story-row'
  | 'workshop'
  | 'hangout';

export interface District {
  id: DistrictId;
  name: string;
  blurb: string;
  /** Real start.ng category slugs this district presents. Empty for link-only districts. */
  categories: string[];
  /** Link-only districts (Workshop, Hangout) point at a real page instead of games. */
  linkTo?: { label: string; url: string };
}
