import type { LeagueMember, Location, Pokemon } from '../domain/types';
import { eliteFour, gymLeaders, locations, pokemon } from './index';

/**
 * Registro de regiões. Para adicionar uma região (ex.: Kanto, Johto...):
 *  1. crie os dados da região (locations, líderes, Elite Four) com ids únicos (ex.: prefixo `kanto-`);
 *  2. crie o componente de mapa (hoje só existe `SinnohMap`) e o `mapId` correspondente;
 *  3. registre um novo `RegionConfig` em `regions` abaixo.
 * O progresso (`capturedPokemon`, TMs, etc.) é indexado por ids globais e continua compartilhado
 * entre regiões; ids de líderes/locais precisam apenas ser únicos entre regiões.
 */
export interface RegionConfig {
  id: string;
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
  /** Pokémon que pertencem à dex regional, ordenados pelo número regional. */
  regionalPokemon: Pokemon[];
  /** Identificador do componente de mapa a usar. */
  mapId: 'sinnoh';
  themeSubtitle: { light: string; dark: string };
}

export const sinnohRegion: RegionConfig = {
  id: 'sinnoh',
  name: 'Sinnoh',
  games: 'Brilliant Diamond / Shining Pearl',
  dexName: 'Sinnoh Dex',
  dexTotal: 151,
  badgeCount: 8,
  locations,
  gymLeaders,
  eliteFour,
  regionalPokemon: pokemon.filter((item) => item.sinnohNumber).sort((a, b) => (a.sinnohNumber ?? 999) - (b.sinnohNumber ?? 999)),
  mapId: 'sinnoh',
  themeSubtitle: { light: 'Sinnoh · Edição Palkia', dark: 'Sinnoh · Edição Dialga' },
};

export const regions: RegionConfig[] = [sinnohRegion];
export const defaultRegion = sinnohRegion;
export const getRegion = (id: string) => regions.find((region) => region.id === id) ?? defaultRegion;
