import type { TaskStatusDto } from '#lib/types.js';

export type TaskOutcome =
	| { state: 'ok' }
	| { state: 'error'; message: string }
	// Toujours en cours au bout du délai : le résultat se verra au prochain rafraîchissement
	| { state: 'timeout' };

interface WaitOptions {
	intervalMs?: number;
	maxAttempts?: number;
	sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Interroge la tâche jusqu'à sa fin. Par défaut toutes les secondes pendant 3 minutes :
// une extinction propre peut attendre jusqu'à 60 s que le conteneur s'arrête de lui-même.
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
		// Session refusée par le backend en cours de suivi : le relais renvoie vers la page de connexion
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
	try {
		const body = (await res.json()) as { message?: unknown };
		if (typeof body.message === 'string') return body.message;
	} catch {
		// Corps non JSON : on retombe sur le code HTTP
	}
	return `Suivi impossible (erreur ${res.status})`;
}
