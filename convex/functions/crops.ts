import { query } from './_generated/server';

export const listCrops = query({
	args: {},
	handler: async (ctx) => {
		const crops = await ctx.db.query('crops').collect();
		return crops.sort((a, b) => a.commonName.localeCompare(b.commonName));
	},
});

// Backwards compatibility with any existing callers.
export const list = listCrops;
