import { describe, expect, it, vi } from 'vitest';
import type { NodeOverviewDto } from '#lib/types.js';
import { getProxmoxOverview } from './proxmox.js';

const API = 'http://backend.test';

const overview: NodeOverviewDto = {
	name: 'pve',
	cpuPercent: 3.2,
	memory: { usedBytes: 1, totalBytes: 2 },
	uptimeSeconds: 60,
	containers: [],
	storages: []
};

const fetchReturning = (res: Response) => vi.fn<typeof fetch>().mockResolvedValue(res);

describe('getProxmoxOverview', () => {
	it('appelle la route du backend et renvoie les données', async () => {
		const fetchMock = fetchReturning(Response.json(overview));

		const result = await getProxmoxOverview(fetchMock, API);

		expect(fetchMock).toHaveBeenCalledWith(`${API}/api/proxmox/overview`, expect.anything());
		expect(result).toEqual({ online: true, data: overview });
	});

	it('reprend le message d’erreur renvoyé par Nest', async () => {
		const body = { statusCode: 503, message: 'Proxmox injoignable', error: 'Service Unavailable' };
		const fetchMock = fetchReturning(Response.json(body, { status: 503 }));

		expect(await getProxmoxOverview(fetchMock, API)).toEqual({
			online: false,
			error: 'Proxmox injoignable'
		});
	});

	it('se rabat sur le code HTTP si la réponse n’est pas du JSON', async () => {
		const fetchMock = fetchReturning(new Response('Bad Gateway', { status: 502 }));

		expect(await getProxmoxOverview(fetchMock, API)).toEqual({
			online: false,
			error: 'Erreur 502 du backend'
		});
	});

	it('signale un backend injoignable sans lever d’erreur', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));

		expect(await getProxmoxOverview(fetchMock, API)).toEqual({
			online: false,
			error: 'Backend injoignable'
		});
	});
});
