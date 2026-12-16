import { API_URL } from '$app/env/private';
import { getProxmoxOverview } from '#lib/server/proxmox.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, depends }) => {
	// Permet à la page de relancer ce chargement avec invalidate('app:proxmox')
	depends('app:proxmox');

	return {
		proxmox: await getProxmoxOverview(fetch, API_URL),
		fetchedAt: new Date().toISOString()
	};
};
