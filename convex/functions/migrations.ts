import { mutation } from './_generated/server';
import { Doc, Id } from './_generated/dataModel';

export const migrateBedOriginsToLocalOffsets = mutation({
  args: {},
  handler: async (ctx) => {
    const areas = await ctx.db.query('areas').collect();
    const beds = await ctx.db.query('beds').collect();

    const bedsByAreaId = new Map<Id<'areas'>, Doc<'beds'>[]>();

    for (const bed of beds) {
      const areaId = bed.areaId as Id<'areas'> | undefined;
      if (!areaId) continue;

      const existing = bedsByAreaId.get(areaId) ?? [];
      existing.push(bed);
      bedsByAreaId.set(areaId, existing);
    }

    let migratedAreas = 0;
    let patchedBeds = 0;

    for (const area of areas) {
      const areaBeds = bedsByAreaId.get(area._id);
      if (!areaBeds || areaBeds.length === 0) continue;

      let minX = Infinity;
      let minY = Infinity;

      for (const bed of areaBeds) {
        const origin = bed.origin ?? { x: 0, y: 0 };
        if (origin.x < minX) minX = origin.x;
        if (origin.y < minY) minY = origin.y;
      }

      if (!Number.isFinite(minX) || !Number.isFinite(minY)) continue;

      const anchor = { x: minX, y: minY };
      await ctx.db.patch(area._id, { layout: anchor, updatedAt: Date.now() });
      migratedAreas += 1;

      for (const bed of areaBeds) {
        const origin = bed.origin ?? { x: 0, y: 0 };
        const newLocal = { x: origin.x - anchor.x, y: origin.y - anchor.y };

        await ctx.db.patch(bed._id, { origin: newLocal, updatedAt: Date.now() });
        patchedBeds += 1;
      }
    }

    const message = `migrateBedOriginsToLocalOffsets: areas=${migratedAreas} beds=${patchedBeds}`;
    console.log(message);

    return { ok: true, migratedAreas, patchedBeds, message } as const;
  },
});
