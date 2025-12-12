import { mutation, query } from './_generated/server';
import { v } from 'convex/values';
import { environmentShape, layoutShape } from '../schema';

const environmentArg = environmentShape;

const MIN_AREA_WIDTH_FT = 6;
const MIN_AREA_HEIGHT_FT = 4;
const AREA_PADDING_FT = 1.5;

const layoutArg = layoutShape;

export const listByGarden = query({
  args: { gardenId: v.string() },
  handler: async ({ db }, { gardenId }) =>
    db.query('areas').filter((q) => q.eq(q.field('gardenId'), gardenId)).collect(),
});

export const listAreasForGarden = query({
  args: { gardenId: v.string() },
  handler: async (ctx, args) =>
    ctx.db
      .query('areas')
      .withIndex('by_garden', (q) => q.eq('gardenId', args.gardenId))
      .collect(),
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
    const area = {
      ...args,
      layout: { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' as const },
      createdAt: now,
      updatedAt: now,
    };
    const id = await db.insert('areas', area);
    return { id, ...area };
  },
});

export const createArea = mutation({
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
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const doc = {
      gardenId: args.gardenId,
      name: args.name,
      kind: args.kind,
      notes: undefined,
      environment: undefined,
      layout: { x: 0, y: 0, orientationDeg: 0, stacking: 'horizontal' as const },
      createdAt: now,
      updatedAt: now,
    } as const;

    const id = await ctx.db.insert('areas', doc);
    return await ctx.db.get(id);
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
    layout: v.optional(layoutArg),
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

export const updateArea = mutation({
  args: {
    areaId: v.id('areas'),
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
    layout: v.optional(layoutArg),
  },
  handler: async (ctx, args) => {
    const { areaId, ...fields } = args;
    const area = await ctx.db.get(areaId);
    if (!area) throw new Error('Area not found');

    const nextLayout = fields.layout
      ? defaultLayout({
          x: fields.layout.x ?? area.layout?.x ?? 0,
          y: fields.layout.y ?? area.layout?.y ?? 0,
          orientationDeg: fields.layout.orientationDeg ?? area.layout?.orientationDeg ?? 0,
          stacking: fields.layout.stacking ?? area.layout?.stacking ?? 'horizontal',
        })
      : area.layout
        ? defaultLayout(area.layout)
        : undefined;

    if (fields.layout && nextLayout) {
      const thisRect = await computeAreaRect(ctx, area, nextLayout);
      const siblings = await ctx.db
        .query('areas')
        .withIndex('by_garden', (q) => q.eq('gardenId', area.gardenId))
        .collect();

      for (const other of siblings) {
        if (other._id === areaId) continue;
        if (!other.layout) continue;
        const otherRect = await computeAreaRect(ctx, other, defaultLayout({
          x: other.layout.x,
          y: other.layout.y,
          orientationDeg: other.layout.orientationDeg ?? 0,
          stacking: other.layout.stacking ?? 'horizontal',
        }));
        if (obbOverlap(thisRect.corners, otherRect.corners)) {
          throw new Error(`Area would overlap "${other.name}". Move it further away.`);
        }
      }
    }

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (fields.name !== undefined) patch.name = fields.name;
    if (fields.kind !== undefined) patch.kind = fields.kind;
    if (fields.notes !== undefined) patch.notes = fields.notes;
    if (fields.environment !== undefined) patch.environment = fields.environment;
    if (fields.layout !== undefined) patch.layout = fields.layout;

    await ctx.db.patch(areaId, patch);
    return await ctx.db.get(areaId);
  },
});

export const remove = mutation({
  args: { id: v.id('areas') },
  handler: async ({ db }, { id }) => {
    await db.delete(id);
    return { id };
  },
});

export const deleteArea = mutation({
  args: { areaId: v.id('areas') },
  handler: async (ctx, args) => {
    await ctx.db.delete(args.areaId);
    return { ok: true };
  },
});

type Layout = {
  x: number;
  y: number;
  orientationDeg: number;
  stacking: 'horizontal' | 'vertical';
};

const defaultLayout = (layout?: { x?: number; y?: number; orientationDeg?: number; stacking?: string }): Layout => ({
  x: layout?.x ?? 0,
  y: layout?.y ?? 0,
  orientationDeg: layout?.orientationDeg ?? 0,
  stacking: (layout?.stacking as Layout['stacking'] | undefined) ?? 'horizontal',
});

const computeAreaRect = async (
  ctx: { db: any },
  area: { _id: string; gardenId: string; layout?: Partial<Layout> },
  layoutOverride: Layout
) => {
  const layout = defaultLayout(layoutOverride);
  const beds = await ctx.db
    .query('beds')
    .withIndex('by_garden', (q: any) => q.eq('gardenId', area.gardenId))
    .filter((q: any) => q.eq(q.field('areaId'), area._id))
    .collect();

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  beds.forEach((bed: any) => {
    const origin = bed.origin ?? { x: 0, y: 0 };
    minX = Math.min(minX, origin.x);
    maxX = Math.max(maxX, origin.x + bed.widthFt);
    minY = Math.min(minY, origin.y);
    maxY = Math.max(maxY, origin.y + bed.lengthFt);
  });

  if (beds.length === 0) {
    minX = 0;
    maxX = MIN_AREA_WIDTH_FT;
    minY = 0;
    maxY = MIN_AREA_HEIGHT_FT;
  }

  let widthFt = Math.max(MIN_AREA_WIDTH_FT, maxX - minX + AREA_PADDING_FT * 2);
  let heightFt = Math.max(MIN_AREA_HEIGHT_FT, maxY - minY + AREA_PADDING_FT * 2);
  if (layout.stacking === 'vertical') {
    [widthFt, heightFt] = [heightFt, widthFt];
  }

  const angleRad = (layout.orientationDeg * Math.PI) / 180;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);

  const corners = [
    { x: layout.x + 0 * cos - 0 * sin, y: layout.y + 0 * sin + 0 * cos },
    { x: layout.x + widthFt * cos - 0 * sin, y: layout.y + widthFt * sin + 0 * cos },
    { x: layout.x + widthFt * cos - heightFt * sin, y: layout.y + widthFt * sin + heightFt * cos },
    { x: layout.x + 0 * cos - heightFt * sin, y: layout.y + 0 * sin + heightFt * cos },
  ];

  return { corners };
};

type Point = { x: number; y: number };

const projectOntoAxis = (points: Point[], axis: Point) => {
  const dots = points.map((p) => p.x * axis.x + p.y * axis.y);
  return { min: Math.min(...dots), max: Math.max(...dots) };
};

const normalize = (axis: Point) => {
  const len = Math.hypot(axis.x, axis.y) || 1;
  return { x: axis.x / len, y: axis.y / len };
};

const obbOverlap = (a: Point[], b: Point[]) => {
  const axes: Point[] = [];
  const addAxes = (pts: Point[]) => {
    for (let i = 0; i < pts.length; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % pts.length];
      const edge = { x: p2.x - p1.x, y: p2.y - p1.y };
      axes.push(normalize({ x: -edge.y, y: edge.x }));
    }
  };
  addAxes(a);
  addAxes(b);

  for (const axis of axes) {
    const projA = projectOntoAxis(a, axis);
    const projB = projectOntoAxis(b, axis);
    if (projA.max < projB.min || projB.max < projA.min) {
      return false;
    }
  }
  return true;
};
