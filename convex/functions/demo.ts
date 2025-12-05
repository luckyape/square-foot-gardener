import { mutation } from './_generated/server';

const DEMO_GARDEN_NAME = 'Demo Garden';
const DEMO_AREA_NAME = 'Field 1';
const DEMO_BED_NAME = 'Bed A';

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

    // Ensure bed.
    const existingBed = (
      await ctx.db
        .query('beds')
        .withIndex('by_garden', (q) => q.eq('gardenId', gardenId))
        .collect()
    )[0];

    const bedId =
      existingBed?._id ??
      (await ctx.db.insert('beds', {
        gardenId,
        areaId,
        name: DEMO_BED_NAME,
        widthFt: 4,
        lengthFt: 8,
        origin: undefined,
        orientationDeg: undefined,
        createdAt: now,
        updatedAt: now,
      }));

    // Ensure crops.
    const ensureCrop = async (commonName: string, slug: string) => {
      const found = (
        await ctx.db
          .query('crops')
          .filter((q) => q.eq(q.field('commonName'), commonName))
          .collect()
      )[0];

      if (found) return found._id;

      return ctx.db.insert('crops', {
        slug,
        commonName,
        lifecycle: 'annual',
        spacing: { perSquare: 1 },
        varietyName: undefined,
        daysToMaturity: undefined,
        frostClass: undefined,
        notes: undefined,
      });
    };

    const carrotId = await ensureCrop('Carrot', 'carrot-demo');
    const bushBeanId = await ensureCrop('Bush Bean', 'bush-bean-demo');

    return {
      gardenId,
      areaId,
      bedId,
      cropIds: { carrot: carrotId, bushBean: bushBeanId },
    };
  },
});
