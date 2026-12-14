export type GameId = 'bdsp' | 'hgss';
export type Tab = 'locations' | 'sinnoh' | 'national' | 'league' | 'postgame' | 'tms';

export interface AppRoute {
  gameId: GameId;
  tab: Tab;
}

const VALID_GAMES = new Set<GameId>(['bdsp', 'hgss']);
const VALID_TABS = new Set<Tab>(['locations', 'sinnoh', 'national', 'league', 'postgame', 'tms']);

export function parseHashRoute(hash: string): AppRoute {
  const clean = hash.replace(/^#\/?/, '').trim();
  const [rawGame, rawTab] = clean.split('/').filter(Boolean);
  const gameId: GameId = VALID_GAMES.has(rawGame as GameId) ? (rawGame as GameId) : 'bdsp';
  const tab: Tab = VALID_TABS.has(rawTab as Tab) ? (rawTab as Tab) : 'locations';
  return { gameId, tab };
}

export function buildHashRoute(gameId: GameId, tab: Tab): string {
  return `#/${gameId}/${tab}`;
}
