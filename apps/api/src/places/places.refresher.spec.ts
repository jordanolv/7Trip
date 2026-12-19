import type { Env } from '../config/env.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { PlacesRefresher } from './places.refresher.js';
import { PLACE_CACHE_MAX_MS, type PlacesService } from './places.service.js';

function fakePrisma() {
  const table = () => ({
    updateMany: vi.fn(async () => ({ count: 0 })),
    findMany: vi.fn(async () => [{ id: 'row-1', placeId: 'g-alcazar' }]),
  });
  return { event: table(), idea: table() };
}

describe('PlacesRefresher', () => {
  const now = new Date('2026-12-19T12:00:00Z');

  it('clears positions past 30 days when Google stays unreachable, keeping the place id and trying again', async () => {
    const prisma = fakePrisma();
    const places = { refreshed: vi.fn(() => Promise.reject(new Error('Google unreachable'))) };
    const refresher = new PlacesRefresher({ PLACES_WORKER: false } as unknown as Env, prisma as unknown as PrismaService, places as unknown as PlacesService);

    await refresher.tick(now);

    for (const table of [prisma.event, prisma.idea]) {
      const [drop] = table.updateMany.mock.calls[0] as unknown as [{ where: { OR: object[] }; data: Record<string, unknown> }];
      expect(drop.where.OR).toContainEqual({ placeRefreshedAt: { lt: new Date(now.getTime() - PLACE_CACHE_MAX_MS) } });
      expect(drop.where.OR).toContainEqual({ placeRefreshedAt: null });
      // The address and position go; the place id stays.
      expect(drop.data).toEqual({ placeAddress: null, placeLat: null, placeLng: null, placeRefreshedAt: null });
      expect(drop.data).not.toHaveProperty('placeId');
      // Still looked for to refresh, and nothing written while Google cannot answer.
      expect(table.findMany).toHaveBeenCalledOnce();
      expect(table.updateMany).toHaveBeenCalledOnce();
    }
    expect(places.refreshed).toHaveBeenCalledTimes(2);
  });
});
