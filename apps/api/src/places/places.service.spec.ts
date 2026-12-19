import { HttpException } from '@nestjs/common';
import type { Env } from '../config/env.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { PLACE_CACHE_MAX_MS, PlacesService, toPlaceLocation } from './places.service.js';

const DAY_MS = 24 * 3600_000;

/** Google stands in for a stub: no request leaves the machine. */
function googleStub() {
  const fetch = vi.fn(async () =>
    Response.json({ id: 'g-alcazar', formattedAddress: 'Patio de Banderas, Séville', location: { latitude: 37.38, longitude: -5.99 } }),
  );
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const service = () =>
  new PlacesService({ PLACES_SOURCE: 'google', GOOGLE_MAPS_API_KEY: 'test-key' } as unknown as Env, {} as PrismaService);

describe('PlacesService.columnsFor', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks Google only once the caller is allowed to write', async () => {
    const fetch = googleStub();
    const order: string[] = [];
    fetch.mockImplementation(async () => {
      order.push('google');
      return Response.json({ id: 'g-alcazar', formattedAddress: 'Patio de Banderas, Séville', location: { latitude: 37.38, longitude: -5.99 } });
    });
    const allowed = vi.fn(async () => {
      order.push('allowed');
    });

    const write = await service().columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, allowed);

    expect(order).toEqual(['allowed', 'google']);
    expect(write(null)).toMatchObject({ place: 'Alcázar', placeId: 'g-alcazar', placeLat: 37.38, placeLng: -5.99 });
  });

  it('never asks Google for someone refused', async () => {
    const fetch = googleStub();
    const refused = new HttpException('Voyage introuvable', 404);

    await expect(service().columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, () => Promise.reject(refused))).rejects.toBe(refused);

    expect(fetch).not.toHaveBeenCalled();
  });

  it('neither checks nor asks for a place typed freely, or one sent again unchanged', async () => {
    const fetch = googleStub();
    const allowed = vi.fn(async () => ({ placeId: 'g-alcazar' }));
    const places = service();

    expect((await places.columnsFor({ place: 'Chez Paco' }, allowed))(null)).toMatchObject({ place: 'Chez Paco', placeId: null, placeLat: null });
    expect(allowed).not.toHaveBeenCalled();

    const resent = await places.columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, allowed);
    expect(resent({ placeId: 'g-alcazar' })).toEqual({ place: 'Alcázar' });
    expect(allowed).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('keeps the place id without a position when Google cannot be reached', async () => {
    googleStub().mockRejectedValue(new TypeError('fetch failed'));

    const write = await service().columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, async () => {});

    expect(write(null)).toEqual({ place: 'Alcázar', placeId: 'g-alcazar', placeAddress: null, placeLat: null, placeLng: null, placeRefreshedAt: null });
  });

  it('does not keep the cache of a place sent again when another one was picked meanwhile', async () => {
    const fetch = googleStub();

    const resent = await service().columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, async () => ({ placeId: 'g-alcazar' }));

    // Under the lock, someone else's place is stored now: the place sent wins, without the other's position.
    expect(resent({ placeId: 'g-giralda' })).toEqual({ place: 'Alcázar', placeId: 'g-alcazar', placeAddress: null, placeLat: null, placeLng: null, placeRefreshedAt: null });
    expect(resent(null)).toMatchObject({ place: 'Alcázar', placeId: 'g-alcazar', placeLat: null });
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('PlacesService lookups kept in memory', () => {
  const t0 = new Date('2026-12-19T12:00:00Z');

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(t0);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('dates a cached place from when Google gave it, not from when it is saved', async () => {
    const fetch = googleStub();
    const places = service();
    await places.lookup('g-alcazar');

    vi.setSystemTime(new Date(t0.getTime() + 20 * 60_000));
    const write = await places.columnsFor({ place: 'Alcázar', placeId: 'g-alcazar' }, async () => {});

    expect(fetch).toHaveBeenCalledOnce();
    expect(write(null)).toMatchObject({ placeId: 'g-alcazar', placeRefreshedAt: t0 });
  });

  it('refreshes with a new lookup, dated then', async () => {
    const fetch = googleStub();
    const places = service();
    await places.lookup('g-alcazar');

    const later = new Date(t0.getTime() + 10 * 60_000);
    vi.setSystemTime(later);

    expect(await places.refreshed('g-alcazar')).toMatchObject({ details: { placeId: 'g-alcazar' }, fetchedAt: later });
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('drops lookups past 30 minutes, and ask Google again', async () => {
    const fetch = googleStub();
    const places = service();
    const kept = (places as unknown as { details: Map<string, unknown> }).details;
    await places.lookup('g-alcazar');

    vi.setSystemTime(new Date(t0.getTime() + 31 * 60_000));
    await places.lookup('g-giralda');

    expect([...kept.keys()]).toEqual(['g-giralda']);
    await places.lookup('g-alcazar');
    expect(fetch).toHaveBeenCalledTimes(3);
  });
});

describe('toPlaceLocation', () => {
  const now = new Date('2026-12-19T12:00:00Z').getTime();
  const row = (refreshedAt: Date | null) => ({ placeAddress: 'Patio de Banderas', placeLat: 37.38, placeLng: -5.99, placeRefreshedAt: refreshedAt });

  it('shows a position refreshed within 30 days', () => {
    expect(toPlaceLocation(row(new Date(now - 29 * DAY_MS)), now)).toEqual({ address: 'Patio de Banderas', lat: 37.38, lng: -5.99 });
    expect(toPlaceLocation(row(new Date(now - PLACE_CACHE_MAX_MS)), now)).not.toBeNull();
  });

  it('hides it past 30 days, before the refresher clears it', () => {
    expect(toPlaceLocation(row(new Date(now - PLACE_CACHE_MAX_MS - 1)), now)).toBeNull();
    expect(toPlaceLocation(row(null), now)).toBeNull();
  });
});
