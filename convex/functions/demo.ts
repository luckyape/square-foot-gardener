import { mutation } from './_generated/server';

const DEMO_GARDEN_NAME = 'Demo Garden';
const DEMO_AREA_NAME = 'Field 1';
const DEMO_BEDS = [
  { name: 'Bed A', widthFt: 4, lengthFt: 8, origin: { x: 0, y: 0 }, orientationDeg: 0 },
  { name: 'Bed B', widthFt: 4, lengthFt: 4, origin: { x: 6, y: 0 }, orientationDeg: 0 },
  { name: 'Bed C', widthFt: 3, lengthFt: 6, origin: { x: 0, y: 10 }, orientationDeg: 0 },
];

export const seedDemoData = mutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();

    // Ensure garden.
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

    // Ensure area.
    const existingArea = (
      await ctx.db
        .query('areas')
        .filter((q) => q.eq(q.field('gardenId'), gardenId))
        .filter((q) => q.eq(q.field('name'), DEMO_AREA_NAME))
        .collect()
    )[0];

    const areaId =
      existingArea?._id ??
      (await ctx.db.insert('areas', {
        gardenId,
        name: DEMO_AREA_NAME,
        kind: 'field',
        notes: undefined,
        environment: undefined,
        createdAt: now,
        updatedAt: now,
      }));

    // Ensure multiple demo beds in the same garden/area.
    const existingBeds = await ctx.db
      .query('beds')
      .withIndex('by_garden', (q) => q.eq('gardenId', gardenId))
      .collect();

    const bedIds = await Promise.all(
      DEMO_BEDS.map(async (bedSpec) => {
        const found = existingBeds.find(
          (b) => b.name === bedSpec.name && b.areaId === areaId
        );

        if (found) return found._id;

        return ctx.db.insert('beds', {
          gardenId,
          areaId,
          name: bedSpec.name,
          widthFt: bedSpec.widthFt,
          lengthFt: bedSpec.lengthFt,
          origin: bedSpec.origin,
          orientationDeg: bedSpec.orientationDeg,
          createdAt: now,
          updatedAt: now,
        });
      })
    );

    // Ensure crops.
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
      gardenId,
      areaId,
      bedIds,
      cropIds: {
        carrot: carrotId,
        lettuce: lettuceId,
        tomato: tomatoId,
        bean: bushBeanId,
        kale: kaleId,
        bushBean: bushBeanId,
      },
    };
  },
});
