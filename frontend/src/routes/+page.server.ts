import { loadOverview } from '#lib/server/overview.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = (event) => loadOverview(event);
