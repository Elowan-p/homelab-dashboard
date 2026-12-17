import { error, fail } from '@sveltejs/kit';
import { PERIOD_PARAM, periodFromParam } from '#lib/metrics/history.js';
import { diffConfig, editableConfig, parseConfigForm } from '#lib/server/container-config-form.js';
import {
	getContainer,
	getContainerMetrics,
	runContainerAction,
	updateContainerConfig
} from '#lib/server/containers.js';
import { isContainerAction } from '@homelab/shared';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ fetch, params, url, depends }) => {
	depends('app:proxmox');

	const id = Number(params.id);
	const { timeframe } = periodFromParam(url.searchParams.get(PERIOD_PARAM));
	const [container, metrics] = await Promise.all([
		getContainer(fetch, id),
		getContainerMetrics(fetch, id, timeframe)
	]);

	if (!container.online && container.status === 404) {
		error(404, `Le conteneur ${id} n’existe pas sur ce nœud.`);
	}

	return { id, container, metrics, timeframe, fetchedAt: new Date().toISOString() };
};

export const actions = {
	power: async ({ request, params, fetch }) => {
		const action = (await request.formData()).get('action');
		if (!isContainerAction(action)) {
			return fail(400, { message: 'Action inconnue' });
		}

		const result = await runContainerAction(fetch, Number(params.id), action);
		if (!result.online) {
			return fail(result.status ?? 503, { message: result.error });
		}
		return { taskId: result.data.taskId };
	},

	config: async ({ request, params, fetch }) => {
		const id = Number(params.id);
		const parsed = parseConfigForm(await request.formData());
		if (!parsed.ok) return fail(400, { message: parsed.message });

		const container = await getContainer(fetch, id);
		if (!container.online) {
			return fail(container.status ?? 503, { message: container.error });
		}

		const update = diffConfig(editableConfig(container.data.config), parsed.value);
		if (Object.keys(update).length === 0) return { saved: false };

		const result = await updateContainerConfig(fetch, id, update);
		if (!result.online) {
			return fail(result.status ?? 503, { message: result.error });
		}
		return { saved: true };
	}
} satisfies Actions;
