import { query } from './_generated/server';
import { v } from 'convex/values';

// Stub that would eventually call OpenAI with context data.
export const plan = query({
  args: { bedId: v.optional(v.string()) },
  handler: async (_ctx, { bedId }) => {
    return { message: 'Planner stub – integrate OpenAI later', bedId };
  },
});
