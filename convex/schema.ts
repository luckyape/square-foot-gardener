import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

export const locationShape = v.object({
  lat: v.optional(v.number()),
  lng: v.optional(v.number()),
  timezone: v.optional(v.string()),
  usdaZone: v.optional(v.string()),
  frostProfileId: v.optional(v.string()),
});

export const environmentShape = v.object({
  sun: v.union(v.literal('full'), v.literal('part'), v.literal('shade')),
  wind: v.union(v.literal('sheltered'), v.literal('exposed')),
  isFrostPocket: v.optional(v.boolean()),
});

export const layoutShape = v.object({
  x: v.number(),
  y: v.number(),
  orientationDeg: v.optional(v.number()),
  stacking: v.optional(v.union(v.literal('horizontal'), v.literal('vertical'))),
});

const schema = defineSchema({
  gardens: defineTable({
    name: v.string(),
    ownerId: v.string(),
    location: v.optional(locationShape),
    createdAt: v.number(),
    updatedAt: v.number(),
  }),
  areas: defineTable({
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
    environment: v.optional(environmentShape),
    layout: v.optional(layoutShape),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_garden', ['gardenId']),
  beds: defineTable({
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    name: v.string(),
    widthFt: v.number(),
    lengthFt: v.number(),
    origin: v.optional(v.object({ x: v.number(), y: v.number() })),
    orientationDeg: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index('by_garden', ['gardenId']),
  crops: defineTable({
    slug: v.string(),
    commonName: v.string(),
    varietyName: v.optional(v.string()),
    lifecycle: v.union(v.literal('annual'), v.literal('biennial'), v.literal('perennial')),
    spacing: v.object({ perSquare: v.number() }),
    daysToMaturity: v.optional(
      v.object({
        fromSeed: v.optional(v.number()),
        fromTransplant: v.optional(v.number()),
      })
    ),
    frostClass: v.optional(v.union(v.literal('tender'), v.literal('half-hardy'), v.literal('hardy'))),
    notes: v.optional(v.string()),
  }),
  placements: defineTable({
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    cropId: v.string(),
    status: v.optional(
      v.union(
        v.literal('planned'),
        v.literal('planted'),
        v.literal('ready'),
        v.literal('harvested')
      )
    ),
    plannedSowDate: v.optional(v.string()),
    actualSowDate: v.optional(v.string()),
    actualHarvestDate: v.optional(v.string()),
    plantsInSquare: v.optional(v.number()),
    successionIndex: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_bed', ['bedId'])
    .index('by_garden', ['gardenId']),
  cropTargets: defineTable({
    gardenId: v.string(),
    areaId: v.optional(v.string()),
    bedId: v.optional(v.string()),
    cropId: v.string(),
    targetPlants: v.number(),
    minPlants: v.optional(v.number()),
    maxPlants: v.optional(v.number()),
    notes: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index('by_garden', ['gardenId'])
    .index('by_garden_crop', ['gardenId', 'cropId']),
  cellLogs: defineTable({
    gardenId: v.string(),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    placementId: v.optional(v.string()),
    createdAt: v.number(),
    type: v.union(
      v.literal('status_change'),
      v.literal('note'),
      v.literal('assistant_note'),
      v.literal('user_date')
    ),
    content: v.optional(v.string()),
    targetDate: v.optional(v.string()),
    previousStatus: v.optional(v.string()),
    newStatus: v.optional(v.string()),
    group: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  })
    .index('by_bed_square', ['bedId', 'squareRow', 'squareCol'])
    .index('by_garden', ['gardenId']),
});

export default schema;
