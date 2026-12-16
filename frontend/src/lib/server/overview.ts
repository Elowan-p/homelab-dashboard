import { API_URL } from '$app/env/private';
import type { ServerLoadEvent } from '@sveltejs/kit';
import { getProxmoxOverview } from './proxmox.js';

// Chargement commun aux pages Vue d'ensemble, Conteneurs et Stockage
export async function loadOverview({ fetch, depends }: Pick<ServerLoadEvent, 'fetch' | 'depends'>) {
	// Permet à la barre du haut de relancer ce chargement avec invalidate('app:proxmox')
	depends('app:proxmox');

	return {
		proxmox: await getProxmoxOverview(fetch, API_URL),
		fetchedAt: new Date().toISOString()
	};
}
