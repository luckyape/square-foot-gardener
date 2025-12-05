import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

import { Id } from './_generated/dataModel';

export const listBedsForGarden = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('beds')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect(),
});

export const getBed = query({
  args: { bedId: v.string() },
  handler: async (ctx, args) => ctx.db.get(args.bedId as Id<'beds'>),
});

export const listByGarden = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('beds')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect(),
});

export const listByArea = query({
  args: { areaId: v.string() },
  handler: async (ctx, args) =>
    ctx.db.query('beds').filter((q) => q.eq(q.field('areaId'), args.areaId)).collect(),
});

export const get = query({
  args: { id: v.id('beds') },
  handler: async (ctx, args) => ctx.db.get(args.id),
});

export const create = mutation({
  args: {
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    name: v.string(),
    widthFt: v.number(),
    lengthFt: v.number(),
    origin: v.optional(v.object({ x: v.number(), y: v.number() })),
    orientationDeg: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const bed = { ...args, createdAt: now, updatedAt: now };
    const id = await ctx.db.insert('beds', bed);
    return { id, ...bed };
  },
});

export const update = mutation({
  args: {
    id: v.id('beds'),
    name: v.optional(v.string()),
    areaId: v.optional(v.string()),
    widthFt: v.optional(v.number()),
    lengthFt: v.optional(v.number()),
    origin: v.optional(v.object({ x: v.number(), y: v.number() })),
    orientationDeg: v.optional(v.number()),
  },
  handler: async (ctx, { id, ...rest }) => {
    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    for (const [key, value] of Object.entries(rest)) {
      if (value !== undefined) patch[key] = value;
    }
    await ctx.db.patch(id, patch);
    return ctx.db.get(id);
  },
});

export const remove = mutation({
  args: { id: v.id('beds') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
    return { id: args.id };
  },
});
