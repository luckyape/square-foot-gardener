import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

const locationArg = v.object({
  lat: v.optional(v.float64()),
  lng: v.optional(v.float64()),
  timezone: v.optional(v.string()),
  usdaZone: v.optional(v.string()),
  frostProfileId: v.optional(v.string()),
});

export const list = query(async ({ db }) => db.query('gardens').collect());

export const get = query({
  args: { id: v.id('gardens') },
  handler: async ({ db }, { id }) => db.get(id),
});

export const create = mutation({
  args: {
    name: v.string(),
    ownerId: v.string(),
    location: v.optional(locationArg),
  },
  handler: async ({ db }, { name, ownerId, location }) => {
    const now = Date.now();
    const garden = { name, ownerId, location, createdAt: now, updatedAt: now };
    const id = await db.insert('gardens', garden);
    return { id, ...garden };
  },
});

export const update = mutation({
  args: {
    id: v.id('gardens'),
    name: v.optional(v.string()),
    location: v.optional(locationArg),
  },
  handler: async ({ db }, { id, name, location }) => {
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (name !== undefined) patch.name = name;
    if (location !== undefined) patch.location = location;
    await db.patch(id, patch);
    return db.get(id);
  },
});

export const remove = mutation({
  args: { id: v.id('gardens') },
  handler: async ({ db }, { id }) => {
    await db.delete(id);
    return { id };
  },
});
