import { ConvexReactClient } from 'convex/react';
import convexConfig from '../../convex/convex.json';

const convexUrl = import.meta.env.VITE_CONVEX_URL || convexConfig.origin;

if (!convexUrl) {
	throw new Error('Convex URL not configured. Set VITE_CONVEX_URL or convexConfig.origin.');
}

export const convex = new ConvexReactClient(convexUrl);
