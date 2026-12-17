import { readErrorMessage } from '#lib/http.js';

/** Issue d'une demande de remontage. */
export type RemountOutcome = { ok: true } | { ok: false; message: string };

/**
 * Demande au frontend (route `/stockage/:name/remonter`) de remonter un
 * stockage, et traduit toute issue en message lisible.
 *
 * @param fetch - `fetch` du navigateur.
 * @param url - Route de remontage du stockage.
 */
export async function requestRemount(
	fetch: typeof globalThis.fetch,
	url: string
): Promise<RemountOutcome> {
	let res: Response;
	try {
		res = await fetch(url, { method: 'POST' });
	} catch {
		return { ok: false, message: 'Dashboard injoignable' };
	}
	if (res.ok) return { ok: true };
	if (res.status === 401) return { ok: false, message: 'Session expirée : reconnectez-vous' };
	return {
		ok: false,
		message: (await readErrorMessage(res)) ?? `Remontage impossible (erreur ${res.status})`
	};
}
