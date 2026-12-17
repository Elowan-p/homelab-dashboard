import { API_URL } from '$app/env/private';
import { error, fail } from '@sveltejs/kit';
import { PERIOD_PARAM, periodFromParam } from '#lib/metrics.js';
import {
	getContainerDetail,
	getContainerMetrics,
	runContainerAction
} from '#lib/server/proxmox.js';
import { isContainerAction } from '#lib/types.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url, depends }) => {
	// Rechargé par le bouton Actualiser et le rafraîchissement automatique
	depends('app:proxmox');

	const id = Number(params.id);
	const { timeframe } = periodFromParam(url.searchParams.get(PERIOD_PARAM));
	const [container, metrics] = await Promise.all([
		getContainerDetail(fetch, API_URL, id),
		getContainerMetrics(fetch, API_URL, id, timeframe)
	]);

	// Un conteneur inconnu est une vraie page introuvable ; un backend en panne reste une page affichable
	if (!container.online && container.status === 404) {
		error(404, `Le conteneur ${id} n’existe pas sur ce nœud.`);
	}

	return { id, container, metrics, timeframe, fetchedAt: new Date().toISOString() };
};

// Form action : SvelteKit refuse les POST venus d'une autre origine (CSRF), et le navigateur ne parle jamais au backend
export const actions = {
	default: async ({ request, params, fetch }) => {
		const action = (await request.formData()).get('action');
		if (!isContainerAction(action)) {
			return fail(400, { message: 'Action inconnue' });
		}

		const result = await runContainerAction(fetch, API_URL, Number(params.id), action);
		if (!result.online) {
			// On garde le code du backend (403, 409…) ; un backend injoignable devient un 503
			return fail(result.status ?? 503, { message: result.error });
		}
		return { taskId: result.data.taskId };
	}
} satisfies Actions;
