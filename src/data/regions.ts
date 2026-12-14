import type { ChecklistItem, LeagueMember, Location, Pokemon } from '../domain/types';
import { eliteFour, gymLeaders, locations, pokemon, postgame } from './index';
import { hgssEliteFour, hgssGymLeaders, hgssLocations, hgssPostgame } from './hgssData';

export interface RegionConfig {
  id: 'bdsp' | 'hgss';
  name: string;
  /** Jogos cobertos (rótulo exibido na interface). */
  games: string;
  /** Nome da Pokédex regional e total de espécies nela. */
  dexName: string;
  dexTotal: number;
  /** Quantidade total de insígnias e membros da Elite Four. */
  badgeCount: number;
  locations: Location[];
  gymLeaders: LeagueMember[];
  eliteFour: LeagueMember[];
  postgame: ChecklistItem[];
  /** Pokémon que pertencem à dex regional, ordenados pelo número regional. */
  regionalPokemon: Pokemon[];
  /** Identificador do componente de mapa a usar. */
  mapId: 'sinnoh' | 'johto';
  themeSubtitle: { light: string; dark: string };
}

export const sinnohRegion: RegionConfig = {
  id: 'bdsp',
  name: 'Sinnoh',
  games: 'Brilliant Diamond / Shining Pearl',
  dexName: 'Sinnoh Dex',
  dexTotal: 151,
  badgeCount: 8,
  locations,
  gymLeaders,
  eliteFour,
  postgame,
  regionalPokemon: pokemon.filter((item) => item.sinnohNumber).sort((a, b) => (a.sinnohNumber ?? 999) - (b.sinnohNumber ?? 999)),
  mapId: 'sinnoh',
  themeSubtitle: { light: 'Sinnoh · Edição Palkia', dark: 'Sinnoh · Edição Dialga' },
};

export const johtoRegion: RegionConfig = {
  id: 'hgss',
  name: 'Johto / Kanto',
  games: 'HeartGold / SoulSilver',
  dexName: 'Johto Dex',
  dexTotal: 256,
  badgeCount: 16,
  locations: hgssLocations,
  gymLeaders: hgssGymLeaders,
  eliteFour: hgssEliteFour,
  postgame: hgssPostgame,
  regionalPokemon: pokemon.filter((item) => item.id <= 251),
  mapId: 'johto',
  themeSubtitle: { light: 'Johto · HeartGold', dark: 'Johto · SoulSilver' },
};

export const regions: RegionConfig[] = [sinnohRegion, johtoRegion];
export const defaultRegion = sinnohRegion;
export const getRegion = (id: string) => regions.find((region) => region.id === id) ?? defaultRegion;
