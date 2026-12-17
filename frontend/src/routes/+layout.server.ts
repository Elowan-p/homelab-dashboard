import { getStorages } from '#lib/server/storage.js';
import { storageAlerts, type StorageAlert } from '#lib/storage/storage.js';
import type { LayoutServerLoad } from './$types';

/**
 * Utilisateur connecté, et alertes de stockage affichées en haut de chaque
 * page (rechargées avec le reste par `invalidate('app:proxmox')`). Si les
 * stockages ne se lisent pas, il n'y a pas d'alerte : la page signale déjà
 * que Proxmox est injoignable.
 */
export const load: LayoutServerLoad = async ({ locals, fetch, depends }) => {
	if (!locals.user) return { user: null, storageAlerts: [] as StorageAlert[] };

	depends('app:proxmox');
	const storages = await getStorages(fetch);

	return {
		user: locals.user,
		storageAlerts: storages.online ? storageAlerts(storages.data) : []
	};
};
