import { readErrorMessage } from '#lib/http.js';
import { isTaskStatusDto } from '@homelab/shared';

/** Issue du suivi d'une tâche Proxmox. Union discriminée par `state`. */
export type TaskOutcome =
	{ state: 'ok' } | { state: 'error'; message: string } | { state: 'timeout' };

/** Réglages du suivi, surtout utiles aux tests. */
interface WaitOptions {
	/** Pause entre deux interrogations (1 s par défaut). */
	intervalMs?: number;
	/** Nombre d'interrogations avant d'abandonner (180 par défaut, soit 3 min). */
	maxAttempts?: number;
	/** Fonction d'attente, remplaçable dans les tests pour ne pas attendre. */
	sleep?: (ms: number) => Promise<void>;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Interroge régulièrement l'état d'une tâche jusqu'à ce qu'elle se termine.
 * Chaque réponse est vérifiée par {@link isTaskStatusDto} avant d'être lue.
 *
 * @param fetch - `fetch` du navigateur ou de SvelteKit.
 * @param url - Route de suivi du frontend : `/taches/<UPID encodé>`.
 * @param options - Intervalle, nombre d'essais et fonction d'attente.
 * @returns `ok` si la tâche a réussi, `error` avec un message lisible si elle
 * a échoué ou si le suivi est impossible, `timeout` si elle dure trop longtemps.
 */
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
			const message = await readErrorMessage(res);
			return { state: 'error', message: message ?? `Suivi impossible (erreur ${res.status})` };
		}

		const task: unknown = await res.json().catch(() => null);
		if (!isTaskStatusDto(task)) {
			return { state: 'error', message: 'Suivi impossible : réponse inattendue du dashboard' };
		}
		if (task.state === 'ok') return { state: 'ok' };
		if (task.state === 'error') {
			return { state: 'error', message: task.error ?? 'La tâche a échoué' };
		}
	}
	return { state: 'timeout' };
}
