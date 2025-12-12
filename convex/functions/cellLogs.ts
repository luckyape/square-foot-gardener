import { mutation, query } from './_generated/server';
import { v } from 'convex/values';

export const list = query({
  args: { bedId: v.string(), squareRow: v.number(), squareCol: v.number() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query('cellLogs')
      .withIndex('by_bed_square', (q) =>
        q
          .eq('bedId', args.bedId)
          .eq('squareRow', args.squareRow)
          .eq('squareCol', args.squareCol)
      )
      .collect();
  },
});

export const create = mutation({
  args: {
    gardenId: v.string(),
    bedId: v.string(),
    squareRow: v.number(),
    squareCol: v.number(),
    placementId: v.optional(v.string()),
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
  },
  handler: async (ctx, args) => {
    const now = Date.now();
    const logId = await ctx.db.insert('cellLogs', {
      ...args,
      createdAt: now,
    });
    return logId;
  },
});
