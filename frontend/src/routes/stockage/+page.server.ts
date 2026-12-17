import { getDisks, getStorages } from '#lib/server/storage.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, depends }) => {
	depends('app:proxmox');

	const [disks, storages] = await Promise.all([getDisks(fetch), getStorages(fetch)]);

	return { disks, storages, fetchedAt: new Date().toISOString() };
};
