/**
 * City Passport: a lightweight, local record of places this browser visited.
 * It stores only what the player actually did in *this* browser (game links
 * opened, districts seen). No accounts, no server, no third parties, no
 * fabricated activity. Everything is derivable and explainable.
 */
import type { Game, Snapshot } from '../types.js';
import { buildGameCategories, districtFor, districtsForGame, districtName } from './data.js';

export const PASSPORT_KEY = 'startng-city.passport.v1';
export const STYLE_HIDDEN_KEY = 'startng-city.passport.hide-style';

export interface Visit {
  name: string;
  by: string;
  at: string; // ISO timestamp
  district: string | null;
}

export interface PassportState {
  visits: Visit[];
  districts: string[];
  hideStyleLabel: boolean;
}

export const emptyPassport = (): PassportState => ({
  visits: [],
  districts: [],
  hideStyleLabel: false,
});

export interface Stamp {
  id: string;
  label: string;
  how: string;
  earned: boolean;
}

/** Record a game the player actually opened from the City. Idempotent per game. */
export function recordVisit(
  state: PassportState,
  game: Game,
  snapshot: Snapshot,
  now: Date = new Date(),
): PassportState {
  const cats = buildGameCategories(snapshot).get(game.name);
  const districts = districtsForGame(cats);
  const visits = state.visits.some((v) => v.name === game.name)
    ? state.visits
    : [
        ...state.visits,
        {
          name: game.name,
          by: game.by,
          at: now.toISOString(),
          district: districts[0] ?? districtFor(cats),
        },
      ];
  const merged = new Set(state.districts);
  for (const d of districts) merged.add(d);
  if (districts[0]) merged.add(districts[0]);
  return { ...state, visits, districts: [...merged].sort() };
}

/**
 * Stamps are memory cues only — no points, no rankings, no unlocks.
 * Each states plainly how it is earned.
 */
export function computeStamps(state: PassportState): Stamp[] {
  const creators = new Set(state.visits.map((v) => v.by));
  return [
    {
      id: 'first-game',
      label: 'First game played',
      how: 'Opened one game from the City.',
      earned: state.visits.length >= 1,
    },
    {
      id: 'three-districts',
      label: 'Three districts visited',
      how: `Visited games from ${state.districts.length} district${state.districts.length === 1 ? '' : 's'} so far.`,
      earned: state.districts.length >= 3,
    },
    {
      id: 'five-games',
      label: 'Five stops on the board',
      how: 'Opened five different games from the City.',
      earned: state.visits.length >= 5,
    },
    {
      id: 'creator-signatures',
      label: 'Creator signatures',
      how: `Games from ${creators.size} different creator${creators.size === 1 ? '' : 's'} in this passport.`,
      earned: creators.size >= 3,
    },
    {
      id: 'first-visit-today',
      label: 'Stamped today',
      how: 'Opened the City and visited a game today.',
      earned: state.visits.some((v) => isSameDay(v.at, new Date())),
    },
  ];
}

export interface StyleLabel {
  label: string;
  /** Plain-language derivation shown next to the label. */
  derived: string;
}

/**
 * Optional play-style label derived only from observable district activity.
 * No personality claims: it says which district the player visited most.
 */
export function playStyleLabel(state: PassportState): StyleLabel | null {
  if (state.visits.length < 2) return null;
  const counts = new Map<string, number>();
  for (const v of state.visits) {
    if (v.district) counts.set(v.district, (counts.get(v.district) ?? 0) + 1);
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const [d, c] of [...counts.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
    if (c > bestCount) { best = d; bestCount = c; }
  }
  if (!best) return null;
  const total = state.visits.length;
  return {
    label: `${districtName(best)} regular`,
    derived: `Derived from this browser's passport: ${bestCount} of your ${total} visited games are in ${districtName(best)}. Hide it any time.`,
  };
}

export function loadPassport(storage: Pick<Storage, 'getItem' | 'setItem'>): PassportState {
  try {
    const raw = storage.getItem(PASSPORT_KEY);
    if (!raw) return emptyPassport();
    const parsed = JSON.parse(raw) as Partial<PassportState>;
    return {
      visits: Array.isArray(parsed.visits) ? parsed.visits : [],
      districts: Array.isArray(parsed.districts) ? parsed.districts : [],
      hideStyleLabel: Boolean(parsed.hideStyleLabel),
    };
  } catch {
    return emptyPassport();
  }
}

export function savePassport(
  storage: Pick<Storage, 'setItem'>,
  state: PassportState,
): void {
  storage.setItem(PASSPORT_KEY, JSON.stringify(state));
}

function isSameDay(iso: string, now: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}
