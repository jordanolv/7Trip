import { HttpException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Env } from '../config/env.js';
import { EventsService, type CreateEventInput, type UpdateEventInput } from '../events/events.service.js';
import { IdeasService, type CreateIdeaInput, type UpdateIdeaInput } from '../ideas/ideas.service.js';
import type { NotificationsService } from '../notifications/notifications.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { TripsService } from '../trips/trips.service.js';
import type { Actor } from '../trips/actor.js';
import { PlacesService } from './places.service.js';

// Saving an idea or an event with a picked place costs a Google lookup: only for whoever may write it.
// Google is a stub here, and the trip lock a stand-in that writes nothing.

const tripId = randomUUID();
const itemId = randomUUID();
const picked = { place: 'Real Alcázar', placeId: 'g-alcazar' };
const outsider: Actor = { kind: 'user', userId: 'outsider' };
const me: Actor = { kind: 'user', userId: 'me' };

function setup({ member }: { member: { id: string; role: 'ORGANIZER' | 'PARTICIPANT' } | null }) {
  const fetch = vi.fn(async () =>
    Response.json({ id: 'g-alcazar', formattedAddress: 'Patio de Banderas, Séville', location: { latitude: 37.38, longitude: -5.99 } }),
  );
  vi.stubGlobal('fetch', fetch);
  const trips = {
    member: vi.fn(async () => {
      if (!member) throw new HttpException('Voyage introuvable', 404);
      return member;
    }),
    withTripLock: vi.fn(async () => 'written'),
  };
  // Someone else's idea or event, with other people on it.
  const stored = { id: itemId, tripId, authorId: 'someone-else', placeId: null, participants: [{ participantId: 'someone-else' }] };
  const prisma = {
    idea: { findFirst: vi.fn(async () => stored) },
    event: { findFirst: vi.fn(async () => stored) },
  };
  const places = new PlacesService({ PLACES_SOURCE: 'google', GOOGLE_MAPS_API_KEY: 'test-key' } as unknown as Env, prisma as unknown as PrismaService);
  const ideas = new IdeasService(prisma as unknown as PrismaService, trips as unknown as TripsService, places);
  const events = new EventsService(prisma as unknown as PrismaService, trips as unknown as TripsService, {} as NotificationsService, places);
  return { fetch, trips, ideas, events };
}

const statusOf = (promise: Promise<unknown>) =>
  promise.then(
    () => 'written',
    (error: unknown) => (error instanceof HttpException ? error.getStatus() : error),
  );

describe('Places looked up on save', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('are never looked up for someone outside the trip', async () => {
    const { fetch, trips, ideas, events } = setup({ member: null });
    const day = { startDate: '2026-12-20', participantIds: [] };

    expect(await statusOf(ideas.create(outsider, tripId, { title: 'Visite', ...picked } as CreateIdeaInput))).toBe(404);
    expect(await statusOf(ideas.update(outsider, tripId, itemId, picked as UpdateIdeaInput))).toBe(404);
    expect(await statusOf(events.create(outsider, tripId, { title: 'Visite', ...day, ...picked } as unknown as CreateEventInput))).toBe(404);
    expect(await statusOf(events.update(outsider, tripId, itemId, picked as UpdateEventInput))).toBe(404);

    expect(fetch).not.toHaveBeenCalled();
    expect(trips.withTripLock).not.toHaveBeenCalled();
  });

  it('are never looked up for a member who may not edit the item', async () => {
    const { fetch, trips, ideas, events } = setup({ member: { id: 'me', role: 'PARTICIPANT' } });

    expect(await statusOf(ideas.update(me, tripId, itemId, picked as UpdateIdeaInput))).toBe(403);
    expect(await statusOf(events.update(me, tripId, itemId, picked as UpdateEventInput))).toBe(403);

    expect(fetch).not.toHaveBeenCalled();
    expect(trips.withTripLock).not.toHaveBeenCalled();
  });

  it('are looked up for whoever may write, then written under the trip lock', async () => {
    const { fetch, trips, ideas, events } = setup({ member: { id: 'me', role: 'ORGANIZER' } });

    expect(await statusOf(ideas.create(me, tripId, { title: 'Visite', ...picked } as CreateIdeaInput))).toBe('written');
    // Another place: the one just looked up would come from the lookup cache.
    const giralda = { place: 'Giralda', placeId: 'g-giralda' };
    expect(await statusOf(events.update(me, tripId, itemId, giralda as UpdateEventInput))).toBe('written');

    expect(fetch).toHaveBeenCalledTimes(2);
    expect(trips.withTripLock).toHaveBeenCalledTimes(2);
  });
});

describe('A place sent again unchanged', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  // Before the lock the idea or event still has the Alcázar; under it, someone else has picked the Giralda.
  function racing() {
    const fetch = vi.fn(async () => Response.json({}));
    vi.stubGlobal('fetch', fetch);
    const mine = { id: 'me', role: 'PARTICIPANT' as const };
    const before = { id: itemId, tripId, authorId: 'me', placeId: 'g-alcazar', participants: [] };
    const now = {
      ...before,
      placeId: 'g-giralda',
      version: 4,
      startDate: new Date('2026-10-20T00:00:00Z'),
      endDate: null,
      startTime: null,
      endTime: null,
    };
    const written: Record<string, unknown>[] = [];
    const update = vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
      written.push(data);
      throw new Error('written');
    });
    const tx = { idea: { findFirst: vi.fn(async () => now), update }, event: { findFirst: vi.fn(async () => now), update } };
    const trips = {
      member: vi.fn(async () => mine),
      withTripLock: vi.fn(async (_actor: Actor, _tripId: string, fn: (db: unknown, locked: { me: typeof mine }) => Promise<unknown>) => fn(tx, { me: mine })),
    };
    const prisma = { idea: { findFirst: vi.fn(async () => before) }, event: { findFirst: vi.fn(async () => before) } };
    const places = new PlacesService({ PLACES_SOURCE: 'google', GOOGLE_MAPS_API_KEY: 'test-key' } as unknown as Env, prisma as unknown as PrismaService);
    const ideas = new IdeasService(prisma as unknown as PrismaService, trips as unknown as TripsService, places);
    const events = new EventsService(prisma as unknown as PrismaService, trips as unknown as TripsService, {} as NotificationsService, places);
    return { fetch, written, ideas, events };
  }

  it('is checked again under the lock, and never mixes its name with the other place’s position', async () => {
    const { fetch, written, ideas, events } = racing();
    // No version sent: nothing else would notice.
    const resent = { place: 'Real Alcázar', placeId: 'g-alcazar' };

    await expect(ideas.update(me, tripId, itemId, resent as UpdateIdeaInput)).rejects.toThrow('written');
    await expect(events.update(me, tripId, itemId, resent as UpdateEventInput)).rejects.toThrow('written');

    const kept = { place: 'Real Alcázar', placeId: 'g-alcazar', placeAddress: null, placeLat: null, placeLng: null, placeRefreshedAt: null };
    expect(written).toHaveLength(2);
    for (const data of written) expect(data).toMatchObject(kept);
    // Google is not asked, before the lock or under it.
    expect(fetch).not.toHaveBeenCalled();
  });
});
