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

export const listPlacementsForGarden = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('placements')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect(),
});

const statusValidator = v.optional(
  v.union(
    v.literal('planned'),
    v.literal('planted'),
    v.literal('ready'),
    v.literal('harvested')
  )
);

export const upsertPlacement = mutation({
  args: {
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    cropId: v.string(),
    status: statusValidator,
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
      const newStatus = args.status ?? 'planned';
      const statusChanged = existing.status !== newStatus;

      await ctx.db.patch(existing._id, { cropId: args.cropId, status: newStatus, updatedAt: now });

      if (statusChanged) {
        await ctx.db.insert('cellLogs', {
          gardenId: args.gardenId,
          bedId: args.bedId,
          squareRow: args.squareRow,
          squareCol: args.squareCol,
          placementId: existing._id,
          type: 'status_change',
          previousStatus: existing.status,
          newStatus: newStatus,
          createdAt: now,
        });
      }

      return { ...existing, cropId: args.cropId, status: newStatus, updatedAt: now };
    }

    const placement = {
      gardenId: args.gardenId,
      areaId: args.areaId ?? undefined,
      bedId: args.bedId,
      squareRow: args.squareRow,
      squareCol: args.squareCol,
      cropId: args.cropId,
      status: args.status ?? 'planned',
      createdAt: now,
      updatedAt: now,
    };

    const id = await ctx.db.insert('placements', placement);

    await ctx.db.insert('cellLogs', {
      gardenId: args.gardenId,
      bedId: args.bedId,
      squareRow: args.squareRow,
      squareCol: args.squareCol,
      placementId: id,
      type: 'status_change',
      newStatus: placement.status,
      createdAt: now,
    });

    return { _id: id, ...placement };
  },
});

export const applyPlacements = mutation({
  args: {
    bedId: v.string(),
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    placements: v.array(
      v.object({
        squareRow: v.number(),
        squareCol: v.number(),
        cropId: v.string(),
        status: statusValidator,
      })
    ),
  },
  handler: async (ctx, args) => {
    const existingPlacements = await ctx.db
      .query('placements')
      .withIndex('by_bed', (q) => q.eq('bedId', args.bedId))
      .collect();

    type PlacementDoc = (typeof existingPlacements)[number];

    const existingByCoord = new Map<string, PlacementDoc>(
      existingPlacements.map((placement) => [
        `${placement.squareRow}:${placement.squareCol}`,
        placement,
      ])
    );

    const now = Date.now();
    const results: PlacementDoc[] = [];

    for (const placement of args.placements) {
      const key = `${placement.squareRow}:${placement.squareCol}`;
      const current = existingByCoord.get(key);

      if (current) {
        const newStatus = placement.status ?? current.status ?? 'planned';
        const statusChanged = current.status !== newStatus;

        const updated: PlacementDoc = {
          ...current,
          cropId: placement.cropId,
          gardenId: args.gardenId,
          areaId: args.areaId ?? current.areaId,
          status: newStatus,
          updatedAt: now,
        } as const;

        await ctx.db.patch(current._id, {
          cropId: updated.cropId,
          gardenId: updated.gardenId,
          areaId: updated.areaId,
          status: updated.status,
          updatedAt: updated.updatedAt,
        });

        if (statusChanged) {
          await ctx.db.insert('cellLogs', {
            gardenId: args.gardenId,
            bedId: args.bedId,
            squareRow: placement.squareRow,
            squareCol: placement.squareCol,
            placementId: current._id,
            type: 'status_change',
            previousStatus: current.status,
            newStatus: newStatus,
            createdAt: now,
          });
        }

        existingByCoord.set(key, updated);
        results.push(updated);
        continue;
      }

      const toInsert = {
        gardenId: args.gardenId,
        areaId: args.areaId ?? undefined,
        bedId: args.bedId,
        squareRow: placement.squareRow,
        squareCol: placement.squareCol,
        cropId: placement.cropId,
        status: placement.status ?? 'planned',
        createdAt: now,
        updatedAt: now,
      } as const;

      const _id = await ctx.db.insert('placements', toInsert);

      await ctx.db.insert('cellLogs', {
        gardenId: args.gardenId,
        bedId: args.bedId,
        squareRow: placement.squareRow,
        squareCol: placement.squareCol,
        placementId: _id,
        type: 'status_change',
        newStatus: toInsert.status,
        createdAt: now,
      });

      const inserted: PlacementDoc = { _id, _creationTime: now, ...toInsert };
      existingByCoord.set(key, inserted);
      results.push(inserted);
    }

    return results;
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
    status: statusValidator,
    plannedSowDate: v.optional(v.string()),
    actualSowDate: v.optional(v.string()),
    actualHarvestDate: v.optional(v.string()),
    plantsInSquare: v.optional(v.number()),
    successionIndex: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const placement = { ...args, status: args.status ?? 'planned', createdAt: now, updatedAt: now };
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
