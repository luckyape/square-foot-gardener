import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const listPlacementsForBed = query({
  args: { bedId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('placements')
      .withIndex('by_bed', (q) => q.eq('bedId', args.bedId))
      .collect(),
});

export const upsertPlacement = mutation({
  args: {
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    cropId: v.string(),
  },
  handler: async (ctx, args) => {
    const existingPlacements = await ctx.db
      .query('placements')
      .withIndex('by_bed', (q) => q.eq('bedId', args.bedId))
      .collect();

    const existing = existingPlacements.find(
      (placement) =>
        placement.squareRow === args.squareRow && placement.squareCol === args.squareCol
    );

    const now = Date.now();

    if (existing) {
      await ctx.db.patch(existing._id, { cropId: args.cropId, updatedAt: now });
      return { ...existing, cropId: args.cropId, updatedAt: now };
    }

    const placement = {
      gardenId: args.gardenId,
      areaId: args.areaId ?? undefined,
      bedId: args.bedId,
      squareRow: args.squareRow,
      squareCol: args.squareCol,
      cropId: args.cropId,
      createdAt: now,
      updatedAt: now,
    };

    const id = await ctx.db.insert('placements', placement);
    return { _id: id, ...placement };
  },
});

export const removePlacement = mutation({
  args: { bedId: v.string(), squareRow: v.number(), squareCol: v.number() },
  handler: async (ctx, args) => {
    const existingPlacements = await ctx.db
      .query('placements')
      .withIndex('by_bed', (q) => q.eq('bedId', args.bedId))
      .collect();

    const existing = existingPlacements.find(
      (placement) =>
        placement.squareRow === args.squareRow && placement.squareCol === args.squareCol
    );

    if (!existing) {
      return { removed: false };
    }

    await ctx.db.delete(existing._id);
    return { removed: true };
  },
});

export const listByBed = query({
  args: { bedId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('placements')
      .withIndex('by_bed', (q) => q.eq('bedId', args.bedId))
      .collect(),
});

export const write = mutation({
  args: {
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    cropId: v.string(),
    plannedSowDate: v.optional(v.string()),
    actualSowDate: v.optional(v.string()),
    actualHarvestDate: v.optional(v.string()),
    plantsInSquare: v.optional(v.number()),
    successionIndex: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const placement = { ...args, createdAt: now, updatedAt: now };
    const id = await ctx.db.insert('placements', placement);
    return { id, ...placement };
  },
});

export const remove = mutation({
  args: { id: v.id('placements') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.id);
    return { id: args.id };
  },
});
