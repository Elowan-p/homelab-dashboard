import { API_URL } from '$app/env/private';
import { error } from '@sveltejs/kit';
import { getContainerDetail } from '#lib/server/proxmox.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, depends }) => {
	// Rechargé par le bouton Actualiser et le rafraîchissement automatique
	depends('app:proxmox');

	const id = Number(params.id);
	const container = await getContainerDetail(fetch, API_URL, id);

	// Un conteneur inconnu est une vraie page introuvable ; un backend en panne reste une page affichable
	if (!container.online && container.status === 404) {
		error(404, `Le conteneur ${id} n’existe pas sur ce nœud.`);
	}

	return { id, container, fetchedAt: new Date().toISOString() };
};
