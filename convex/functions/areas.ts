import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

const environmentArg = v.object({
  sun: v.union(v.literal('full'), v.literal('part'), v.literal('shade')),
  wind: v.union(v.literal('sheltered'), v.literal('exposed')),
  isFrostPocket: v.optional(v.boolean()),
});

export const listByGarden = query({
  args: { gardenId: v.string() },
  handler: async ({ db }, { gardenId }) =>
    db.query('areas').filter((q) => q.eq(q.field('gardenId'), gardenId)).collect(),
});

export const get = query({
  args: { id: v.id('areas') },
  handler: async ({ db }, { id }) => db.get(id),
});

export const create = mutation({
  args: {
    gardenId: v.string(),
    name: v.string(),
    kind: v.union(
      v.literal('field'),
      v.literal('greenhouse'),
      v.literal('raisedBeds'),
      v.literal('orchardEdge'),
      v.literal('containers'),
      v.literal('other')
    ),
    notes: v.optional(v.string()),
    environment: v.optional(environmentArg),
  },
  handler: async ({ db }, args) => {
    const now = Date.now();
    const area = { ...args, createdAt: now, updatedAt: now };
    const id = await db.insert('areas', area);
    return { id, ...area };
  },
});

export const update = mutation({
  args: {
    id: v.id('areas'),
    name: v.optional(v.string()),
    kind: v.optional(
      v.union(
        v.literal('field'),
        v.literal('greenhouse'),
        v.literal('raisedBeds'),
        v.literal('orchardEdge'),
        v.literal('containers'),
        v.literal('other')
      )
    ),
    notes: v.optional(v.string()),
    environment: v.optional(environmentArg),
  },
  handler: async ({ db }, { id, ...rest }) => {
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) patch[key] = value;
    }
    await db.patch(id, patch);
    return db.get(id);
  },
});

export const remove = mutation({
  args: { id: v.id('areas') },
  handler: async ({ db }, { id }) => {
    await db.delete(id);
    return { id };
  },
});
