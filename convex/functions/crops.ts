import { query } from './_generated/server';

export const list = query(async ({ db }) => db.query('crops').collect());
