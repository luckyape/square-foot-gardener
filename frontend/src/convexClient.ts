import { ConvexReactClient } from 'convex/react';

const convexUrl = import.meta.env.VITE_CONVEX_URL;

if (!convexUrl) {
  throw new Error('Convex URL not configured. Set VITE_CONVEX_URL.');
}

export const convex = new ConvexReactClient(convexUrl);
