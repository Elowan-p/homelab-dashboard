import { API_URL } from '$app/env/private';
import { json } from '@sveltejs/kit';
import { getTaskStatus } from '#lib/server/proxmox.js';
import type { RequestHandler } from './$types';

// Relais en lecture seule vers le backend, interrogé en boucle par la page pendant une action
export const GET: RequestHandler = async ({ fetch, params }) => {
	const task = await getTaskStatus(fetch, API_URL, params.taskId);
	if (!task.online) {
		return json({ message: task.error }, { status: task.status ?? 503 });
	}
	return json(task.data, { headers: { 'cache-control': 'no-store' } });
};
