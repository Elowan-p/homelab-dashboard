import { API_URL } from '$app/env/private';
import { getDisks, getStorages } from '#lib/server/proxmox.js';
import type { PageServerLoad } from './$types';

// Disques et stockages se chargent séparément : l'un peut s'afficher quand l'autre échoue
export const load: PageServerLoad = async ({ fetch, depends }) => {
	depends('app:proxmox');

	const [disks, storages] = await Promise.all([
		getDisks(fetch, API_URL),
		getStorages(fetch, API_URL)
	]);

	return { disks, storages, fetchedAt: new Date().toISOString() };
};
