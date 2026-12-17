import { json } from '@sveltejs/kit';
import { getTaskStatus } from '#lib/server/tasks.js';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ fetch, params }) => {
	const task = await getTaskStatus(fetch, params.taskId);
	if (!task.online) {
		return json({ message: task.error }, { status: task.status ?? 503 });
	}
	return json(task.data, { headers: { 'cache-control': 'no-store' } });
};
