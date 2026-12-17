import { afterEach, describe, expect, it, vi } from 'vitest';
import { actions, load } from './+page.server.js';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

type LoadEvent = Parameters<typeof load>[0];

const runLoad = (fetch: typeof globalThis.fetch, id = '105', search = '') =>
	load({
		fetch,
		params: { id },
		url: new URL(`http://dashboard.test/conteneurs/${id}${search}`),
		depends: vi.fn()
	} as unknown as LoadEvent);

const urlOf = (input: string | URL | Request) =>
	input instanceof Request ? input.url : input.toString();

// Répond selon la route demandée, quel que soit l’ordre des appels parallèles
const routedFetch = (routes: Record<string, () => Response>) =>
	vi.fn<typeof fetch>((input) => {
		const { pathname } = new URL(urlOf(input));
		const reply = routes[pathname];
		if (!reply) throw new Error(`Route non prévue : ${pathname}`);
		return Promise.resolve(reply());
	});

describe('historique de la fiche conteneur', () => {
	const detail = () => Response.json({ id: 105, name: 'jellyfin' });
	const points = [
		{
			time: 1_734_000_000_000,
			cpuPercent: 4.4,
			memory: { usedBytes: 1, totalBytes: 2 },
			netInBytesPerSecond: 3,
			netOutBytesPerSecond: 4
		}
	];

	it('demande la période choisie dans l’URL', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/containers/105': detail,
			'/api/proxmox/containers/105/metrics': () => Response.json(points)
		});

		const data = await runLoad(fetchMock, '105', '?periode=semaine');

		expect(fetchMock).toHaveBeenCalledWith(
			'http://backend.test/api/proxmox/containers/105/metrics?timeframe=week',
			expect.anything()
		);
		expect(data).toMatchObject({ timeframe: 'week', metrics: { online: true, data: points } });
	});

	it('prend la dernière heure pour une période inconnue', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/containers/105': detail,
			'/api/proxmox/containers/105/metrics': () => Response.json(points)
		});

		expect(await runLoad(fetchMock, '105', '?periode=decennie')).toMatchObject({
			timeframe: 'hour'
		});
	});

	it('affiche la fiche même si l’historique est indisponible', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/containers/105': detail,
			'/api/proxmox/containers/105/metrics': () =>
				Response.json({ statusCode: 503, message: 'Proxmox injoignable' }, { status: 503 })
		});

		expect(await runLoad(fetchMock)).toMatchObject({
			container: { online: true },
			metrics: { online: false, error: 'Proxmox injoignable' }
		});
	});
});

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

describe('session refusée par le backend', () => {
	it('renvoie vers la page de connexion', async () => {
		const unauthorized = Response.json(
			{ statusCode: 401, message: 'Unauthorized' },
			{ status: 401 }
		);

		await expect(
			runLoad(vi.fn<typeof fetch>().mockResolvedValue(unauthorized))
		).rejects.toMatchObject({ status: 303, location: '/connexion' });
	});
});

describe('action sur le conteneur', () => {
	type ActionEvent = Parameters<typeof actions.default>[0];

	const runAction = (fetch: typeof globalThis.fetch, action: string) => {
		const body = new FormData();
		body.set('action', action);
		const request = new Request('http://dashboard.test/conteneurs/105', { method: 'POST', body });
		return actions.default({ fetch, request, params: { id: '105' } } as unknown as ActionEvent);
	};

	it('transmet l’action au backend et renvoie l’identifiant de la tâche', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ taskId: 'UPID:pve:1' }, { status: 202 }));

		expect(await runAction(fetchMock, 'reboot')).toEqual({ taskId: 'UPID:pve:1' });
		expect(fetchMock).toHaveBeenCalledWith(
			'http://backend.test/api/proxmox/containers/105/actions',
			expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'reboot' }) })
		);
	});

	it('refuse une action inconnue sans appeler le backend', async () => {
		const fetchMock = vi.fn<typeof fetch>();

		expect(await runAction(fetchMock, 'destroy')).toMatchObject({ status: 400 });
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('garde le code et le message du backend quand il refuse', async () => {
		const conflict = Response.json(
			{
				statusCode: 409,
				message: 'Action « start » impossible : le conteneur 105 est déjà démarré'
			},
			{ status: 409 }
		);

		expect(
			await runAction(vi.fn<typeof fetch>().mockResolvedValue(conflict), 'start')
		).toMatchObject({
			status: 409,
			data: { message: 'Action « start » impossible : le conteneur 105 est déjà démarré' }
		});
	});
});
