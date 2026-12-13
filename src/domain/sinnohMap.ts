export type MapPoint = readonly [number, number];

export interface MapRouteFeature {
  id: string;
  shortLabel: string;
  path: readonly MapPoint[];
  labelAt: MapPoint;
  water?: boolean;
}

export interface MapNodeFeature {
  id: string;
  shortLabel: string;
  x: number;
  y: number;
  labelPos?: 'top' | 'bottom' | 'left' | 'right';
}

export interface MapDockFeature {
  id: string;
  shortLabel: string;
  subtitle: string;
}

export interface MapReferenceCity {
  name: string;
  x: number;
  y: number;
  labelPos?: 'top' | 'bottom' | 'left' | 'right';
}

export const SINNOH_VIEWBOX = { width: 1000, height: 720 } as const;

/** Non-encounter reference cities shown subtly for geographical orientation. */
export const SINNOH_REFERENCE_CITIES: readonly MapReferenceCity[] = [
  { name: 'Sandgem', x: 245, y: 585, labelPos: 'bottom' },
  { name: 'Jubilife', x: 245, y: 500, labelPos: 'left' },
  { name: 'Eterna', x: 355, y: 318, labelPos: 'left' },
  { name: 'Hearthome', x: 525, y: 465, labelPos: 'top' },
  { name: 'Solaceon', x: 642, y: 412, labelPos: 'left' },
  { name: 'Veilstone', x: 760, y: 392, labelPos: 'right' },
  { name: 'Snowpoint', x: 432, y: 112, labelPos: 'right' },
  { name: 'Fight Area', x: 668, y: 235, labelPos: 'left' },
  { name: 'Survival Area', x: 696, y: 158, labelPos: 'left' },
];

/** All 30 Sinnoh routes (201–230) positioned along their canonical paths. */
export const SINNOH_MAP_ROUTES: readonly MapRouteFeature[] = [
  { id: 'route-201', shortLabel: '201', path: [[190, 585], [245, 585]], labelAt: [218, 578] },
  { id: 'route-202', shortLabel: '202', path: [[245, 585], [245, 500]], labelAt: [245, 542] },
  { id: 'route-203', shortLabel: '203', path: [[245, 500], [342, 500]], labelAt: [294, 496] },
  { id: 'route-204', shortLabel: '204', path: [[245, 500], [245, 405]], labelAt: [245, 452] },
  { id: 'route-205', shortLabel: '205', path: [[245, 405], [285, 385], [285, 318], [355, 318]], labelAt: [285, 355] },
  { id: 'route-206', shortLabel: '206', path: [[355, 318], [355, 442]], labelAt: [355, 382] },
  { id: 'route-207', shortLabel: '207', path: [[355, 442], [355, 488], [412, 488]], labelAt: [388, 476] },
  { id: 'route-208', shortLabel: '208', path: [[432, 465], [525, 465]], labelAt: [478, 465] },
  { id: 'route-209', shortLabel: '209', path: [[525, 465], [642, 465], [642, 412]], labelAt: [592, 465] },
  { id: 'route-210', shortLabel: '210', path: [[642, 412], [642, 318], [528, 318]], labelAt: [615, 345] },
  { id: 'route-211', shortLabel: '211', path: [[355, 318], [528, 318]], labelAt: [442, 318] },
  { id: 'route-212', shortLabel: '212', path: [[525, 465], [525, 598], [620, 598]], labelAt: [548, 598] },
  { id: 'route-213', shortLabel: '213', path: [[620, 598], [735, 598], [735, 558]], labelAt: [684, 598] },
  { id: 'route-214', shortLabel: '214', path: [[760, 392], [760, 495]], labelAt: [760, 444] },
  { id: 'route-215', shortLabel: '215', path: [[642, 392], [760, 392]], labelAt: [701, 392] },
  { id: 'route-216', shortLabel: '216', path: [[432, 248], [346, 248], [346, 200]], labelAt: [385, 248] },
  { id: 'route-217', shortLabel: '217', path: [[346, 200], [346, 130]], labelAt: [346, 165] },
  { id: 'route-218', shortLabel: '218', path: [[154, 500], [245, 500]], labelAt: [200, 500], water: true },
  { id: 'route-219', shortLabel: '219', path: [[245, 585], [245, 628]], labelAt: [245, 612], water: true },
  { id: 'route-220', shortLabel: '220', path: [[245, 628], [318, 650]], labelAt: [284, 646], water: true },
  { id: 'route-221', shortLabel: '221', path: [[318, 650], [412, 650]], labelAt: [365, 650] },
  { id: 'route-222', shortLabel: '222', path: [[745, 558], [866, 558]], labelAt: [808, 558] },
  { id: 'route-223', shortLabel: '223', path: [[866, 558], [866, 456]], labelAt: [866, 508], water: true },
  { id: 'route-224', shortLabel: '224', path: [[895, 424], [932, 368]], labelAt: [924, 394] },
  { id: 'route-225', shortLabel: '225', path: [[668, 235], [668, 162], [696, 158]], labelAt: [668, 198] },
  { id: 'route-226', shortLabel: '226', path: [[696, 158], [798, 158]], labelAt: [748, 158], water: true },
  { id: 'route-227', shortLabel: '227', path: [[798, 158], [798, 102]], labelAt: [798, 130] },
  { id: 'route-228', shortLabel: '228', path: [[798, 158], [835, 196], [835, 245]], labelAt: [835, 206] },
  { id: 'route-229', shortLabel: '229', path: [[772, 248], [835, 248]], labelAt: [804, 248] },
  { id: 'route-230', shortLabel: '230', path: [[668, 248], [772, 248]], labelAt: [722, 248], water: true },
];

/** Geographic cities, lakes, caves, dungeons, forests, islands, and parks. */
export const SINNOH_MAP_NODES: readonly MapNodeFeature[] = [
  // Southwest & West Sinnoh
  { id: 'twinleaf-town', shortLabel: 'Twinleaf', x: 185, y: 590, labelPos: 'bottom' },
  { id: 'lake-verity', shortLabel: 'Lake Verity', x: 146, y: 556, labelPos: 'left' },
  { id: 'canalave-city', shortLabel: 'Canalave', x: 142, y: 500, labelPos: 'left' },
  { id: 'iron-island', shortLabel: 'Iron Island', x: 168, y: 392, labelPos: 'left' },
  { id: 'full-moon-island-off-of-canalave-town-then-roams-sinnoh', shortLabel: 'Fullmoon Island', x: 108, y: 266, labelPos: 'bottom' },
  { id: 'ramanas-park', shortLabel: 'Ramanas Park', x: 425, y: 650, labelPos: 'right' },

  // Floaroma & Eterna corridor
  { id: 'ravaged-path', shortLabel: 'Ravaged Path', x: 222, y: 444, labelPos: 'left' },
  { id: 'floaroma-town', shortLabel: 'Floaroma', x: 245, y: 405, labelPos: 'left' },
  { id: 'valley-windworks', shortLabel: 'Valley Windworks', x: 294, y: 405, labelPos: 'bottom' },
  { id: 'fuego-ironworks', shortLabel: 'Fuego Ironworks', x: 236, y: 350, labelPos: 'left' },
  { id: 'eterna-forest', shortLabel: 'Eterna Forest', x: 298, y: 302, labelPos: 'top' },
  { id: 'old-chateau', shortLabel: 'Old Chateau', x: 268, y: 280, labelPos: 'left' },

  // Oreburgh & Mt. Coronet spine
  { id: 'oreburgh-gate', shortLabel: 'Oreburgh Gate', x: 314, y: 514, labelPos: 'bottom' },
  { id: 'oreburgh-city', shortLabel: 'Oreburgh', x: 348, y: 502, labelPos: 'bottom' },
  { id: 'oreburgh-mine', shortLabel: 'Oreburgh Mine', x: 368, y: 534, labelPos: 'bottom' },
  { id: 'wayward-cave', shortLabel: 'Wayward Cave', x: 382, y: 410, labelPos: 'right' },
  { id: 'mt-coronet', shortLabel: 'Mt. Coronet', x: 445, y: 395, labelPos: 'right' },
  { id: 'spear-pillar', shortLabel: 'Spear Pillar', x: 445, y: 356, labelPos: 'right' },
  { id: 'celestic-town', shortLabel: 'Celestic', x: 528, y: 318, labelPos: 'top' },

  // Northern Snowpoint & Acuity
  { id: 'acuity-lakefront', shortLabel: 'Acuity Lakefront', x: 374, y: 122, labelPos: 'left' },
  { id: 'lake-acuity', shortLabel: 'Lake Acuity', x: 365, y: 92, labelPos: 'left' },
  { id: 'snowpoint-temple', shortLabel: 'Snowpoint Temple', x: 432, y: 84, labelPos: 'top' },

  // Central & South Sinnoh
  { id: 'trophy-garden', shortLabel: 'Trophy Garden', x: 500, y: 536, labelPos: 'left' },
  { id: 'pastoria-city', shortLabel: 'Pastoria', x: 620, y: 598, labelPos: 'bottom' },
  { id: 'great-marsh', shortLabel: 'Great Marsh', x: 620, y: 562, labelPos: 'top' },
  { id: 'lost-tower', shortLabel: 'Lost Tower', x: 618, y: 492, labelPos: 'bottom' },
  { id: 'solaceon-ruins', shortLabel: 'Solaceon Ruins', x: 672, y: 422, labelPos: 'right' },

  // East Sinnoh, Valor, Sunyshore & League
  { id: 'maniac-tunnel', shortLabel: 'Maniac Tunnel', x: 726, y: 452, labelPos: 'left' },
  { id: 'ruin-maniac-s-cave', shortLabel: "Ruin Maniac's Cave", x: 788, y: 422, labelPos: 'top' },
  { id: 'valor-lakefront', shortLabel: 'Valor Lakefront', x: 735, y: 558, labelPos: 'bottom' },
  { id: 'lake-valor', shortLabel: 'Lake Valor', x: 738, y: 516, labelPos: 'left' },
  { id: 'sendoff-spring', shortLabel: 'Sendoff Spring', x: 792, y: 500, labelPos: 'bottom' },
  { id: 'turnback-cave', shortLabel: 'Turnback Cave', x: 806, y: 470, labelPos: 'left' },
  { id: 'sunyshore-city', shortLabel: 'Sunyshore', x: 866, y: 558, labelPos: 'right' },
  { id: 'victory-road', shortLabel: 'Victory Road', x: 866, y: 440, labelPos: 'right' },
  { id: 'pokemon-league', shortLabel: 'Pokémon League', x: 866, y: 392, labelPos: 'left' },

  // Battle Zone (Northeast Island)
  { id: 'stark-mountain', shortLabel: 'Stark Mountain', x: 798, y: 84, labelPos: 'top' },
  { id: 'resort-area', shortLabel: 'Resort Area', x: 772, y: 266, labelPos: 'bottom' },
];

/** Region-wide special zones and event/roaming variants displayed in the map dock. */
export const SINNOH_MAP_DOCK: readonly MapDockFeature[] = [
  { id: 'grand-underground', shortLabel: 'Grand Underground', subtitle: 'Subterrâneo de Sinnoh' },
  { id: 'honey-trees', shortLabel: 'Honey Trees', subtitle: 'Árvores de mel' },
  { id: 'open-water', shortLabel: 'Open water', subtitle: 'Surf em mar aberto' },
  { id: 'other-routes', shortLabel: 'Other routes', subtitle: 'Encontros em múltiplas rotas' },
  { id: 'lake-verity-then-roams-sinnoh', shortLabel: 'Lake Verity (Errante)', subtitle: 'Mesprit · circula Sinnoh' },
  { id: 'valley-windworks-friday-only', shortLabel: 'Valley Windworks (Sexta)', subtitle: 'Evento de sexta-feira' },
  { id: 'the-old-chateau', shortLabel: 'The Old Chateau', subtitle: 'Encontro especial da mansão' },
];

export const ALL_MAPPED_LOCATION_IDS: ReadonlySet<string> = new Set([
  ...SINNOH_MAP_ROUTES.map((item) => item.id),
  ...SINNOH_MAP_NODES.map((item) => item.id),
  ...SINNOH_MAP_DOCK.map((item) => item.id),
]);

export function pointsToSvgPath(points: readonly MapPoint[]): string {
  return points.map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`).join(' ');
}

export function getMapLocationPoint(id: string): MapPoint | null {
  const route = SINNOH_MAP_ROUTES.find((item) => item.id === id);
  if (route) return route.labelAt;
  const node = SINNOH_MAP_NODES.find((item) => item.id === id);
  if (node) return [node.x, node.y];
  return null;
}
