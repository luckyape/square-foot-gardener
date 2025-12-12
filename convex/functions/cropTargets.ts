import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const listTargetsForGarden = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) => {
    const targets = await ctx.db
      .query('cropTargets')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect();

    return targets.sort((a, b) => {
      const cropComparison = a.cropId.localeCompare(b.cropId);
      if (cropComparison !== 0) return cropComparison;

      const bedA = a.bedId ?? '';
      const bedB = b.bedId ?? '';
      return bedA.localeCompare(bedB);
    });
  },
});

export const getTargetsForScope = query({
  args: { gardenId: v.string(), areaId: v.optional(v.string()), bedId: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const targets = await ctx.db
      .query('cropTargets')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect();

    return targets.filter((target) => {
      const areaMatches = args.areaId === undefined || (target.areaId ?? null) === (args.areaId ?? null);
      const bedMatches = args.bedId === undefined || (target.bedId ?? null) === (args.bedId ?? null);
      return areaMatches && bedMatches;
    });
  },
});

export const upsertTarget = mutation({
  args: {
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.optional(v.string()),
    cropId: v.string(),
    targetPlants: v.number(),
    minPlants: v.optional(v.number()),
    maxPlants: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingForCrop = await ctx.db
      .query('cropTargets')
      .withIndex('by_garden_crop', (q) => q.eq('gardenId', args.gardenId).eq('cropId', args.cropId))
      .collect();

    const areaKey = args.areaId ?? null;
    const bedKey = args.bedId ?? null;

    const existing = existingForCrop.find(
      (target) => (target.areaId ?? null) === areaKey && (target.bedId ?? null) === bedKey
    );

    const now = Date.now();

    if (existing) {
      const patch = {
        areaId: args.areaId ?? undefined,
        bedId: args.bedId ?? undefined,
        targetPlants: args.targetPlants,
        minPlants: args.minPlants,
        maxPlants: args.maxPlants,
        notes: args.notes,
        updatedAt: now,
      } as const;

      await ctx.db.patch(existing._id, patch);
      return { ...existing, ...patch };
    }

    const target = {
      gardenId: args.gardenId,
      areaId: args.areaId ?? undefined,
      bedId: args.bedId ?? undefined,
      cropId: args.cropId,
      targetPlants: args.targetPlants,
      minPlants: args.minPlants,
      maxPlants: args.maxPlants,
      notes: args.notes,
      createdAt: now,
      updatedAt: now,
    } as const;

    const _id = await ctx.db.insert('cropTargets', target);
    return { _id, ...target };
  },
});

export const getGardenTargetProgress = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) => {
    const targets = await ctx.db
      .query('cropTargets')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect();

    const placements = await ctx.db
      .query('placements')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect();

    const crops = await ctx.db.query('crops').collect();
    const cropsById = new Map<string, (typeof crops)[number]>(
      crops.map((crop) => [crop._id as string, crop])
    );

    const progress = targets.map((target) => {
      const areaKey = target.areaId ?? null;
      const bedKey = target.bedId ?? null;

      let assignedPlants = 0;
      let plantedPlants = 0;
      let harvestedPlants = 0;

      placements.forEach((placement) => {
        if (placement.gardenId !== target.gardenId) return;
        if (areaKey !== null && (placement.areaId ?? null) !== areaKey) return;
        if (bedKey !== null && (placement.bedId ?? null) !== bedKey) return;
        if (placement.cropId !== target.cropId) return;

        const plantsPerSquare =
          placement.plantsInSquare ?? cropsById.get(placement.cropId)?.spacing?.perSquare ?? 1;

        const status =
          (placement as any).status ??
          (placement.actualHarvestDate ? 'harvested' : placement.actualSowDate ? 'planted' : 'planned');

        assignedPlants += plantsPerSquare;
        if (status !== 'planned') plantedPlants += plantsPerSquare;
        if (status === 'harvested') harvestedPlants += plantsPerSquare;
      });

      const cropInfo = cropsById.get(target.cropId);

      return {
        targetId: target._id,
        gardenId: target.gardenId,
        areaId: target.areaId ?? undefined,
        bedId: target.bedId ?? undefined,
        cropId: target.cropId,
        targetPlants: target.targetPlants,
        minPlants: target.minPlants,
        maxPlants: target.maxPlants,
        assignedPlants,
        plantedPlants,
        harvestedPlants,
        cropCommonName: cropInfo?.commonName,
        cropVarietyName: cropInfo?.varietyName,
      } as const;
    });

    return progress.sort((a, b) => {
      const cropA = a.cropCommonName ?? '';
      const cropB = b.cropCommonName ?? '';
      const cropCompare = cropA.localeCompare(cropB);
      if (cropCompare !== 0) return cropCompare;

      const bedA = a.bedId ?? a.areaId ?? '';
      const bedB = b.bedId ?? b.areaId ?? '';
      return bedA.localeCompare(bedB);
    });
  },
});
