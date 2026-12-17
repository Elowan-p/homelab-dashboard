import type { TaskStatusDto } from '#lib/types.js';

export type TaskOutcome =
	{ state: 'ok' } | { state: 'error'; message: string } | { state: 'timeout' };

interface WaitOptions {
	intervalMs?: number;
	maxAttempts?: number;
	sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function waitForTask(
	fetch: typeof globalThis.fetch,
	url: string,
	{ intervalMs = 1_000, maxAttempts = 180, sleep = wait }: WaitOptions = {}
): Promise<TaskOutcome> {
	for (let attempt = 0; attempt < maxAttempts; attempt++) {
		await sleep(intervalMs);

		let res: Response;
		try {
			res = await fetch(url, { cache: 'no-store' });
		} catch {
			return { state: 'error', message: 'Suivi impossible : le dashboard ne répond plus' };
		}
		if (res.redirected) {
			return { state: 'error', message: 'Session expirée : reconnectez-vous' };
		}
		if (!res.ok) {
			return { state: 'error', message: await readMessage(res) };
		}

		const task = (await res.json()) as TaskStatusDto;
		if (task.state === 'ok') return { state: 'ok' };
		if (task.state === 'error') {
			return { state: 'error', message: task.error ?? 'La tâche a échoué' };
		}
	}
	return { state: 'timeout' };
}

async function readMessage(res: Response): Promise<string> {
	const body = (await res.json().catch(() => null)) as { message?: unknown } | null;
	return typeof body?.message === 'string'
		? body.message
		: `Suivi impossible (erreur ${res.status})`;
}
