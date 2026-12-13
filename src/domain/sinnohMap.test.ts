import { describe, expect, it } from 'vitest';
import { locations } from '../data';
import { ALL_MAPPED_LOCATION_IDS, getMapLocationPoint, SINNOH_MAP_DOCK, SINNOH_MAP_NODES, SINNOH_MAP_ROUTES } from './sinnohMap';

describe('sinnohMap dataset', () => {
  it('maps every location in gameData exactly once without missing or unknown IDs', () => {
    const locationIds = new Set(locations.map((item) => item.id));
    const allMappedList = [
      ...SINNOH_MAP_ROUTES.map((item) => item.id),
      ...SINNOH_MAP_NODES.map((item) => item.id),
      ...SINNOH_MAP_DOCK.map((item) => item.id),
    ];

    // No duplicate entries across routes, nodes, and dock
    expect(new Set(allMappedList).size).toBe(allMappedList.length);

    // Every location in gameData is represented on the map or dock
    const missing = [...locationIds].filter((id) => !ALL_MAPPED_LOCATION_IDS.has(id));
    expect(missing).toEqual([]);

    // No stale/unknown IDs in the map dataset
    const extra = [...ALL_MAPPED_LOCATION_IDS].filter((id) => !locationIds.has(id));
    expect(extra).toEqual([]);
  });

  it('looks up map coordinates for routes and nodes and returns null for dock/unknown IDs', () => {
    expect(getMapLocationPoint('route-201')).toEqual([218, 578]);
    expect(getMapLocationPoint('mt-coronet')).toEqual([445, 395]);
    expect(getMapLocationPoint('grand-underground')).toBeNull();
    expect(getMapLocationPoint('non-existent-id')).toBeNull();
  });
});
