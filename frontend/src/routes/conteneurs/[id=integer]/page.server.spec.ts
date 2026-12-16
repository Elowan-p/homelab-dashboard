import { afterEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server.js';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

type LoadEvent = Parameters<typeof load>[0];

const runLoad = (fetch: typeof globalThis.fetch, id = '105') =>
	load({ fetch, params: { id }, depends: vi.fn() } as unknown as LoadEvent);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('chargement de la fiche conteneur', () => {
	it('affiche la page avec une erreur quand le backend ne répond pas', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		// fetch qui reste sans réponse jusqu'à l'expiration du délai, comme un backend bloqué
		const hangingFetch = vi.fn<typeof fetch>(
			(_url, init) =>
				new Promise((_resolve, reject) => {
					const signal = init?.signal as AbortSignal;
					signal.addEventListener('abort', () => reject(signal.reason as Error));
				})
		);
		// Vrai délai d'expiration, raccourci à 20 ms pour ne pas attendre 12 s
		const realTimeout = AbortSignal.timeout.bind(AbortSignal);
		const timeoutSpy = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => realTimeout(20));

		const data = await runLoad(hangingFetch);

		expect(timeoutSpy).toHaveBeenCalledWith(12_000);

		expect(hangingFetch).toHaveBeenCalledWith(
			'http://backend.test/api/proxmox/containers/105',
			expect.anything()
		);
		expect(data).toMatchObject({
			id: 105,
			container: { online: false, error: 'Le backend ne répond pas', status: null }
		});
	});

	it('affiche la page avec une erreur quand le backend est éteint', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const refusedFetch = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));

		const data = await runLoad(refusedFetch);

		expect(data).toMatchObject({
			container: { online: false, error: 'Backend injoignable' }
		});
	});

	it('renvoie une page 404 pour un conteneur inconnu', async () => {
		const notFound = Response.json(
			{ statusCode: 404, message: 'Conteneur 999 introuvable sur le nœud pve' },
			{ status: 404 }
		);

		await expect(
			runLoad(vi.fn<typeof fetch>().mockResolvedValue(notFound), '999')
		).rejects.toMatchObject({
			status: 404
		});
	});
});
