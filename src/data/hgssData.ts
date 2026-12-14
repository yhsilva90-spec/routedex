import type { ChecklistItem, LeagueMember, Location } from '../domain/types';

const trainer = (slug: string) => `https://play.pokemonshowdown.com/sprites/trainers/${slug}.png`;
const badge = (slug: string) => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/badges/${slug}.png`;

export const hgssGymLeaders: LeagueMember[] = [
  { id: 'hgss-gym-1', kind: 'gym', order: 1, name: 'Falkner', city: 'Violet City', badgeName: 'Zephyr Badge', specialty: 'Flying', leaderImage: trainer('falkner'), badgeImage: badge('1') },
  { id: 'hgss-gym-2', kind: 'gym', order: 2, name: 'Bugsy', city: 'Azalea Town', badgeName: 'Hive Badge', specialty: 'Bug', leaderImage: trainer('bugsy'), badgeImage: badge('2') },
  { id: 'hgss-gym-3', kind: 'gym', order: 3, name: 'Whitney', city: 'Goldenrod City', badgeName: 'Plain Badge', specialty: 'Normal', leaderImage: trainer('whitney'), badgeImage: badge('3') },
  { id: 'hgss-gym-4', kind: 'gym', order: 4, name: 'Morty', city: 'Ecruteak City', badgeName: 'Fog Badge', specialty: 'Ghost', leaderImage: trainer('morty'), badgeImage: badge('4') },
  { id: 'hgss-gym-5', kind: 'gym', order: 5, name: 'Chuck', city: 'Cianwood City', badgeName: 'Storm Badge', specialty: 'Fighting', leaderImage: trainer('chuck'), badgeImage: badge('5') },
  { id: 'hgss-gym-6', kind: 'gym', order: 6, name: 'Jasmine', city: 'Olivine City', badgeName: 'Mineral Badge', specialty: 'Steel', leaderImage: trainer('jasmine'), badgeImage: badge('6') },
  { id: 'hgss-gym-7', kind: 'gym', order: 7, name: 'Pryce', city: 'Mahogany Town', badgeName: 'Glacier Badge', specialty: 'Ice', leaderImage: trainer('pryce'), badgeImage: badge('7') },
  { id: 'hgss-gym-8', kind: 'gym', order: 8, name: 'Clair', city: 'Blackthorn City', badgeName: 'Rising Badge', specialty: 'Dragon', leaderImage: trainer('clair'), badgeImage: badge('8') },
  { id: 'hgss-gym-9', kind: 'gym', order: 9, name: 'Lt. Surge', city: 'Vermilion City', badgeName: 'Thunder Badge', specialty: 'Electric', leaderImage: trainer('ltsurge'), badgeImage: badge('3') },
  { id: 'hgss-gym-10', kind: 'gym', order: 10, name: 'Sabrina', city: 'Saffron City', badgeName: 'Marsh Badge', specialty: 'Psychic', leaderImage: trainer('sabrina'), badgeImage: badge('6') },
  { id: 'hgss-gym-11', kind: 'gym', order: 11, name: 'Erika', city: 'Celadon City', badgeName: 'Rainbow Badge', specialty: 'Grass', leaderImage: trainer('erika'), badgeImage: badge('4') },
  { id: 'hgss-gym-12', kind: 'gym', order: 12, name: 'Janine', city: 'Fuchsia City', badgeName: 'Soul Badge', specialty: 'Poison', leaderImage: trainer('janine'), badgeImage: badge('5') },
  { id: 'hgss-gym-13', kind: 'gym', order: 13, name: 'Misty', city: 'Cerulean City', badgeName: 'Cascade Badge', specialty: 'Water', leaderImage: trainer('misty'), badgeImage: badge('2') },
  { id: 'hgss-gym-14', kind: 'gym', order: 14, name: 'Brock', city: 'Pewter City', badgeName: 'Boulder Badge', specialty: 'Rock', leaderImage: trainer('brock'), badgeImage: badge('1') },
  { id: 'hgss-gym-15', kind: 'gym', order: 15, name: 'Blaine', city: 'Seafoam Islands', badgeName: 'Volcano Badge', specialty: 'Fire', leaderImage: trainer('blaine'), badgeImage: badge('7') },
  { id: 'hgss-gym-16', kind: 'gym', order: 16, name: 'Blue', city: 'Viridian City', badgeName: 'Earth Badge', specialty: 'Mixed', leaderImage: trainer('blue'), badgeImage: badge('8') },
];

export const hgssEliteFour: LeagueMember[] = [
  { id: 'hgss-e4-1', kind: 'elite-four', order: 1, name: 'Will', specialty: 'Psychic', leaderImage: trainer('will') },
  { id: 'hgss-e4-2', kind: 'elite-four', order: 2, name: 'Koga', specialty: 'Poison', leaderImage: trainer('koga') },
  { id: 'hgss-e4-3', kind: 'elite-four', order: 3, name: 'Bruno', specialty: 'Fighting', leaderImage: trainer('bruno') },
  { id: 'hgss-e4-4', kind: 'elite-four', order: 4, name: 'Karen', specialty: 'Dark', leaderImage: trainer('karen') },
  { id: 'hgss-e4-5', kind: 'elite-four', order: 5, name: 'Lance', badgeName: 'Campeão', specialty: 'Dragon', leaderImage: trainer('lance') },
];

const enc = (locationId: string, id: string, pokemonId: number, method: string, time: 'morning' | 'day' | 'night' | 'unknown' = 'day') => ({
  id,
  pokemonId,
  locationId,
  method,
  versions: ['BD', 'SP'] as ('BD' | 'SP')[],
  times: [time] as ('morning' | 'day' | 'night' | 'unknown')[],
});

export const hgssLocations: Location[] = [
  {
    id: 'johto-new-bark-town',
    name: 'New Bark Town',
    category: 'area',
    encounters: [
      enc('johto-new-bark-town', 'hgss-nbt-152', 152, 'Starter'),
      enc('johto-new-bark-town', 'hgss-nbt-155', 155, 'Starter'),
      enc('johto-new-bark-town', 'hgss-nbt-158', 158, 'Starter'),
      enc('johto-new-bark-town', 'hgss-nbt-72', 72, 'Surf'),
    ],
  },
  {
    id: 'johto-route-29',
    name: 'Route 29',
    category: 'route',
    encounters: [
      enc('johto-route-29', 'hgss-r29-16', 16, 'Grass', 'day'),
      enc('johto-route-29', 'hgss-r29-161', 161, 'Grass', 'day'),
      enc('johto-route-29', 'hgss-r29-163', 163, 'Grass', 'night'),
      enc('johto-route-29', 'hgss-r29-19', 19, 'Grass'),
    ],
  },
  {
    id: 'johto-route-30',
    name: 'Route 30',
    category: 'route',
    encounters: [
      enc('johto-route-30', 'hgss-r30-10', 10, 'Grass'),
      enc('johto-route-30', 'hgss-r30-13', 13, 'Grass'),
      enc('johto-route-30', 'hgss-r30-165', 165, 'Grass', 'morning'),
      enc('johto-route-30', 'hgss-r30-167', 167, 'Grass', 'night'),
      enc('johto-route-30', 'hgss-r30-60', 60, 'Surf'),
    ],
  },
  {
    id: 'johto-sprout-tower',
    name: 'Sprout Tower',
    category: 'area',
    encounters: [
      enc('johto-sprout-tower', 'hgss-st-19', 19, 'Interior'),
      enc('johto-sprout-tower', 'hgss-st-92', 92, 'Interior', 'night'),
    ],
  },
  {
    id: 'johto-ruins-of-alph',
    name: 'Ruins of Alph',
    category: 'area',
    encounters: [
      enc('johto-ruins-of-alph', 'hgss-roa-201', 201, 'Interior'),
      enc('johto-ruins-of-alph', 'hgss-roa-177', 177, 'Grass'),
      enc('johto-ruins-of-alph', 'hgss-roa-235', 235, 'Grass'),
    ],
  },
  {
    id: 'johto-route-32',
    name: 'Route 32',
    category: 'route',
    encounters: [
      enc('johto-route-32', 'hgss-r32-179', 179, 'Grass'),
      enc('johto-route-32', 'hgss-r32-187', 187, 'Grass', 'day'),
      enc('johto-route-32', 'hgss-r32-194', 194, 'Grass', 'night'),
      enc('johto-route-32', 'hgss-r32-69', 69, 'Grass'),
    ],
  },
  {
    id: 'johto-union-cave',
    name: 'Union Cave',
    category: 'area',
    encounters: [
      enc('johto-union-cave', 'hgss-uc-74', 74, 'Cave'),
      enc('johto-union-cave', 'hgss-uc-95', 95, 'Cave'),
      enc('johto-union-cave', 'hgss-uc-27', 27, 'Cave'),
      enc('johto-union-cave', 'hgss-uc-131', 131, 'Surf'),
    ],
  },
  {
    id: 'johto-ilex-forest',
    name: 'Ilex Forest',
    category: 'area',
    encounters: [
      enc('johto-ilex-forest', 'hgss-if-43', 43, 'Grass', 'night'),
      enc('johto-ilex-forest', 'hgss-if-46', 46, 'Grass'),
      enc('johto-ilex-forest', 'hgss-if-204', 204, 'Headbutt'),
      enc('johto-ilex-forest', 'hgss-if-214', 214, 'Headbutt'),
    ],
  },
  {
    id: 'johto-national-park',
    name: 'National Park',
    category: 'area',
    encounters: [
      enc('johto-national-park', 'hgss-np-123', 123, 'Bug-Catching Contest'),
      enc('johto-national-park', 'hgss-np-127', 127, 'Bug-Catching Contest'),
      enc('johto-national-park', 'hgss-np-191', 191, 'Grass', 'day'),
    ],
  },
  {
    id: 'johto-burned-tower',
    name: 'Burned Tower',
    category: 'area',
    encounters: [
      enc('johto-burned-tower', 'hgss-bt-109', 109, 'Interior'),
      enc('johto-burned-tower', 'hgss-bt-126', 126, 'Interior'),
      enc('johto-burned-tower', 'hgss-bt-243', 243, 'Roam'),
      enc('johto-burned-tower', 'hgss-bt-244', 244, 'Roam'),
    ],
  },
  {
    id: 'johto-lake-of-rage',
    name: 'Lake of Rage',
    category: 'area',
    encounters: [
      enc('johto-lake-of-rage', 'hgss-lor-130', 130, 'Special'),
      enc('johto-lake-of-rage', 'hgss-lor-129', 129, 'Surf'),
    ],
  },
  {
    id: 'johto-ice-path',
    name: 'Ice Path',
    category: 'area',
    encounters: [
      enc('johto-ice-path', 'hgss-ip-220', 220, 'Cave'),
      enc('johto-ice-path', 'hgss-ip-215', 215, 'Cave', 'night'),
      enc('johto-ice-path', 'hgss-ip-124', 124, 'Cave'),
      enc('johto-ice-path', 'hgss-ip-225', 225, 'Cave'),
    ],
  },
  {
    id: 'johto-whirl-islands',
    name: 'Whirl Islands',
    category: 'area',
    encounters: [
      enc('johto-whirl-islands', 'hgss-wi-86', 86, 'Cave'),
      enc('johto-whirl-islands', 'hgss-wi-116', 116, 'Surf'),
      enc('johto-whirl-islands', 'hgss-wi-249', 249, 'Special'),
    ],
  },
  {
    id: 'johto-bell-tower',
    name: 'Bell Tower',
    category: 'area',
    encounters: [
      enc('johto-bell-tower', 'hgss-bell-250', 250, 'Special'),
    ],
  },
  {
    id: 'johto-mt-silver',
    name: 'Mt. Silver',
    category: 'area',
    encounters: [
      enc('johto-mt-silver', 'hgss-ms-246', 246, 'Cave'),
      enc('johto-mt-silver', 'hgss-ms-215', 215, 'Grass', 'night'),
      enc('johto-mt-silver', 'hgss-ms-216', 216, 'Grass'),
      enc('johto-mt-silver', 'hgss-ms-229', 229, 'Grass'),
    ],
  },
];

export const hgssPostgame: ChecklistItem[] = [
  { id: 1, title: 'Embarcar no S.S. Aqua em Olivine City rumo a Kanto' },
  { id: 2, title: 'Restaurar a energia da Power Plant em Kanto' },
  { id: 3, title: 'Acordar e capturar o Snorlax na Route 11' },
  { id: 4, title: 'Conquistar todas as 8 insígnias de Kanto' },
  { id: 5, title: 'Capturar Suicune na Route 25 e os Cães Lendários (Raikou / Entei)' },
  { id: 6, title: 'Capturar Lugia (Whirl Islands) e Ho-Oh (Bell Tower)' },
  { id: 7, title: 'Derrotar Red no topo do Mt. Silver' },
  { id: 8, title: 'Revanche com os 16 Líderes de Ginásio no Fighting Dojo (Saffron)' },
  { id: 9, title: 'Capturar Mewtwo na Cerulean Cave' },
  { id: 10, title: 'Capturar as Aves Lendárias: Articuno (Seafoam), Zapdos (Power Plant) e Moltres (Mt. Silver)' },
  { id: 11, title: 'Capturar Kyogre / Groudon / Rayquaza na Embedded Tower' },
  { id: 12, title: 'Capturar Latias ou Latios vagando por Kanto' },
  { id: 13, title: 'Pegar o Eevee do Bill em Goldenrod e ter todas as evoluções (Vaporeon, Jolteon, Flareon, Espeon, Umbreon)' },
  { id: 14, title: 'Completar o alfabeto dos 28 Unown nas Ruins of Alph' },
  { id: 15, title: 'Vencer o Bug-Catching Contest no National Park' },
  { id: 16, title: 'Conquistar troféus no Pokéathlon Dome' },
  { id: 17, title: 'Desafiar os Frontier Brains na Battle Frontier' },
  { id: 18, title: 'Eventos especiais: Spiky-eared Pichu (Ilex Forest) e Sinjoh Ruins' },
];
