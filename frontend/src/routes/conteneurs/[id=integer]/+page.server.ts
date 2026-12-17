import { API_URL } from '$app/env/private';
import { error, fail } from '@sveltejs/kit';
import { PERIOD_PARAM, periodFromParam } from '#lib/metrics.js';
import { diffConfig, editableConfig, parseConfigForm } from '#lib/server/container-config.js';
import {
	getContainerDetail,
	getContainerMetrics,
	runContainerAction,
	updateContainerConfig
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

// Form actions : SvelteKit refuse les POST venus d'une autre origine (CSRF), et le navigateur ne parle jamais au backend
export const actions = {
	power: async ({ request, params, fetch }) => {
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
	},

	// Le formulaire envoie tous les champs ; on compare à la config actuelle pour n'envoyer que ce qui change
	config: async ({ request, params, fetch }) => {
		const id = Number(params.id);
		const parsed = parseConfigForm(await request.formData());
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const container = await getContainerDetail(fetch, API_URL, id);
		if (!container.online) {
			return fail(container.status ?? 503, { message: container.error });
		}

		const update = diffConfig(editableConfig(container.data.config), parsed.value);
		if (Object.keys(update).length === 0) return { saved: false };

		const result = await updateContainerConfig(fetch, API_URL, id, update);
		if (!result.online) {
			return fail(result.status ?? 503, { message: result.error });
		}
		return { saved: true };
	}
} satisfies Actions;
