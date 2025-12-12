import { MutationCtx, mutation } from './_generated/server';

const DEMO_GARDEN_NAME = 'Demo Garden';

type DemoAreaSpec = {
  name: string;
  layout: { x: number; y: number; orientationDeg?: number; stacking?: 'horizontal' | 'vertical' };
  kind: 'field' | 'greenhouse' | 'raisedBeds' | 'orchardEdge' | 'containers' | 'other';
  beds: Array<{
    name: string;
    widthFt: number;
    lengthFt: number;
    origin: { x: number; y: number };
    orientationDeg?: number;
  }>;
};

// Area anchors are global; bed origins are local offsets relative to the area anchor.
const DEMO_AREAS: DemoAreaSpec[] = [
  {
    name: 'Row 1',
    layout: { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' },
    kind: 'field',
    beds: [
      { name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0 },
      { name: 'Bed 2', widthFt: 4, lengthFt: 10, origin: { x: 5, y: 0 }, orientationDeg: 0 },
      { name: 'Bed 3', widthFt: 4, lengthFt: 10, origin: { x: 10, y: 0 }, orientationDeg: 0 },
    ],
  },
  {
    name: 'Row 2',
    layout: { x: 0, y: 15, orientationDeg: 0, stacking: 'horizontal' },
    kind: 'field',
    beds: [
      { name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0 },
      { name: 'Bed 2', widthFt: 4, lengthFt: 10, origin: { x: 5, y: 0 }, orientationDeg: 0 },
    ],
  },
  {
    name: 'Row 3',
    layout: { x: 0, y: 30, orientationDeg: 0, stacking: 'horizontal' },
    kind: 'field',
    beds: [{ name: 'Bed 1', widthFt: 4, lengthFt: 10, origin: { x: 0, y: 0 }, orientationDeg: 0 }],
  },
];

const ensureCrops = async (ctx: MutationCtx) => {
  const ensureCrop = async (commonName: string, slug: string, perSquare: number, daysToMaturity?: number) => {
    const found = (
      await ctx.db
        .query('crops')
        .filter((q) => q.eq(q.field('slug'), slug))
        .collect()
    )[0];

    if (found) return found._id;

    return ctx.db.insert('crops', {
      slug,
      commonName,
      lifecycle: 'annual',
      spacing: { perSquare },
      varietyName: undefined,
      daysToMaturity: daysToMaturity ? { fromSeed: daysToMaturity } : undefined,
      frostClass: undefined,
      notes: undefined,
    });
  };

  const carrotId = await ensureCrop('Carrot', 'carrot', 16, 65);
  const lettuceId = await ensureCrop('Lettuce', 'lettuce', 4, 55);
  const tomatoId = await ensureCrop('Tomato', 'tomato', 1, 80);
  const bushBeanId = await ensureCrop('Bush Bean', 'bush-bean', 4, 60);
  const kaleId = await ensureCrop('Kale', 'kale', 1, 70);

  return {
    carrot: carrotId,
    lettuce: lettuceId,
    tomato: tomatoId,
    bean: bushBeanId,
    kale: kaleId,
    bushBean: bushBeanId,
  };
};

const seedDemo = async (ctx: MutationCtx) => {
  const now = Date.now();

  const existingGarden = (
    await ctx.db
      .query('gardens')
      .filter((q) => q.eq(q.field('name'), DEMO_GARDEN_NAME))
      .collect()
  )[0];

  const gardenId =
    existingGarden?._id ??
    (await ctx.db.insert('gardens', {
      name: DEMO_GARDEN_NAME,
      ownerId: 'demo-owner',
      location: undefined,
      createdAt: now,
      updatedAt: now,
    }));

  const areas = await Promise.all(
    DEMO_AREAS.map(async (areaSpec) => {
      const found = (
        await ctx.db
          .query('areas')
          .withIndex('by_garden', (q) => q.eq('gardenId', gardenId))
          .filter((q) => q.eq(q.field('name'), areaSpec.name))
          .collect()
      )[0];

      if (found) {
        const updates: Record<string, unknown> = {};

        const layoutChanged =
          !found.layout ||
          found.layout.x !== areaSpec.layout.x ||
          found.layout.y !== areaSpec.layout.y ||
          (areaSpec.layout.orientationDeg ?? 0) !== (found.layout?.orientationDeg ?? 0) ||
          (areaSpec.layout.stacking ?? 'horizontal') !== (found.layout?.stacking ?? 'horizontal');

        if (layoutChanged) updates.layout = areaSpec.layout;
        if (found.kind !== areaSpec.kind) updates.kind = areaSpec.kind;

        if (Object.keys(updates).length > 0) {
          await ctx.db.patch(found._id, { ...updates, updatedAt: now });
        }

        return { id: found._id, name: found.name, layout: areaSpec.layout };
      }

      const newId = await ctx.db.insert('areas', {
        gardenId,
        name: areaSpec.name,
        kind: areaSpec.kind,
        notes: undefined,
        environment: undefined,
        layout: areaSpec.layout,
        createdAt: now,
        updatedAt: now,
      });

      return { id: newId, name: areaSpec.name, layout: areaSpec.layout };
    })
  );

  // Fetch all existing beds once to avoid N queries.
  const existingBeds = await ctx.db
    .query('beds')
    .withIndex('by_garden', (q) => q.eq('gardenId', gardenId))
    .collect();

  const beds = await Promise.all(
    areas.flatMap((area, areaIndex) =>
      DEMO_AREAS[areaIndex].beds.map(async (bedSpec) => {
        const found = existingBeds.find((b) => b.name === bedSpec.name && b.areaId === area.id);

        if (found) {
          const updates: Record<string, unknown> = {};
          const originChanged =
            !found.origin ||
            found.origin.x !== bedSpec.origin.x ||
            found.origin.y !== bedSpec.origin.y;

          if (originChanged) updates.origin = bedSpec.origin;
          if (found.widthFt !== bedSpec.widthFt) updates.widthFt = bedSpec.widthFt;
          if (found.lengthFt !== bedSpec.lengthFt) updates.lengthFt = bedSpec.lengthFt;
          if (found.orientationDeg !== bedSpec.orientationDeg) updates.orientationDeg = bedSpec.orientationDeg;

          if (Object.keys(updates).length > 0) {
            await ctx.db.patch(found._id, { ...updates, updatedAt: now });
          }

          return { id: found._id, name: found.name, areaId: area.id };
        }

        const newId = await ctx.db.insert('beds', {
          gardenId,
          areaId: area.id,
          name: bedSpec.name,
          widthFt: bedSpec.widthFt,
          lengthFt: bedSpec.lengthFt,
          origin: bedSpec.origin,
          orientationDeg: bedSpec.orientationDeg,
          createdAt: now,
          updatedAt: now,
        });

        return { id: newId, name: bedSpec.name, areaId: area.id };
      })
    )
  );

  const cropIds = await ensureCrops(ctx);

  const summary = {
    gardenId,
    areas: areas.map((a) => ({ id: a.id, name: a.name, layout: a.layout })),
    beds: beds.map((b) => ({ id: b.id, name: b.name, areaId: b.areaId })),
    cropIds,
  };

  console.log('[seedDemoData] seeded', {
    gardenId,
    areaCount: areas.length,
    bedCount: beds.length,
    layouts: areas.map((a) => ({ name: a.name, layout: a.layout })),
  });

  return summary;
};

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => seedDemo(ctx),
});

export const resetDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    const garden = (
      await ctx.db
        .query('gardens')
        .filter((q) => q.eq(q.field('name'), DEMO_GARDEN_NAME))
        .collect()
    )[0];

    if (garden) {
      const gardenId = garden._id;

      const [placements, cropTargets, beds, areas] = await Promise.all([
        ctx.db.query('placements').withIndex('by_garden', (q) => q.eq('gardenId', gardenId)).collect(),
        ctx.db.query('cropTargets').withIndex('by_garden', (q) => q.eq('gardenId', gardenId)).collect(),
        ctx.db.query('beds').withIndex('by_garden', (q) => q.eq('gardenId', gardenId)).collect(),
        ctx.db.query('areas').withIndex('by_garden', (q) => q.eq('gardenId', gardenId)).collect(),
      ]);

      await Promise.all(placements.map((p) => ctx.db.delete(p._id)));
      await Promise.all(cropTargets.map((t) => ctx.db.delete(t._id)));
      await Promise.all(beds.map((b) => ctx.db.delete(b._id)));
      await Promise.all(areas.map((a) => ctx.db.delete(a._id)));
      await ctx.db.delete(gardenId);
    }

    const seeded = await seedDemo(ctx);

    return { reset: true, ...seeded };
  },
});
