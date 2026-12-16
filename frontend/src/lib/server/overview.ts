import { API_URL } from '$app/env/private';
import type { ServerLoadEvent } from '@sveltejs/kit';
import { getProxmoxOverview } from './proxmox.js';

export async function loadOverview({ fetch, depends }: Pick<ServerLoadEvent, 'fetch' | 'depends'>) {
	depends('app:proxmox');

	return {
		proxmox: await getProxmoxOverview(fetch, API_URL),
		fetchedAt: new Date().toISOString()
	};
}
