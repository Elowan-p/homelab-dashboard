import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NodeOverviewDto } from '@homelab/shared';
import { getContainer } from './containers.js';
import { getOverview } from './node.js';
import { getTaskStatus } from './tasks.js';

const API = 'http://backend.test';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

const overview: NodeOverviewDto = {
	name: 'pve',
	cpuPercent: 3.2,
	memory: { usedBytes: 1, totalBytes: 2 },
	uptimeSeconds: 60,
	containers: [],
	storages: []
};

const fetchReturning = (res: Response) => vi.fn<typeof fetch>().mockResolvedValue(res);

afterEach(() => {
	vi.restoreAllMocks();
});

describe('getOverview', () => {
	it('appelle la route du backend et renvoie les données', async () => {
		const fetchMock = fetchReturning(Response.json(overview));

		const result = await getOverview(fetchMock);

		expect(fetchMock).toHaveBeenCalledWith(`${API}/api/proxmox/overview`, expect.anything());
		expect(result).toEqual({ online: true, data: overview });
	});

	it('reprend le message d’erreur renvoyé par Nest', async () => {
		const body = { statusCode: 503, message: 'Proxmox injoignable', error: 'Service Unavailable' };
		const fetchMock = fetchReturning(Response.json(body, { status: 503 }));

		expect(await getOverview(fetchMock)).toEqual({
			online: false,
			error: 'Proxmox injoignable',
			status: 503
		});
	});

	it('se rabat sur le code HTTP si la réponse n’est pas du JSON', async () => {
		const fetchMock = fetchReturning(new Response('Bad Gateway', { status: 502 }));

		expect(await getOverview(fetchMock)).toEqual({
			online: false,
			error: 'Erreur 502 du backend',
			status: 502
		});
	});

	it('signale un backend injoignable sans lever d’erreur', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('fetch failed'));

		expect(await getOverview(fetchMock)).toEqual({
			online: false,
			error: 'Backend injoignable',
			status: null
		});
	});
});

describe('getContainer', () => {
	it('appelle la route du conteneur demandé', async () => {
		const fetchMock = fetchReturning(Response.json({ id: 105 }));

		await getContainer(fetchMock, 105);

		expect(fetchMock).toHaveBeenCalledWith(
			`${API}/api/proxmox/containers/105`,
			expect.objectContaining({ signal: expect.any(AbortSignal) as AbortSignal })
		);
	});

	it('garde le code 404 pour que la page puisse afficher « introuvable »', async () => {
		const body = { statusCode: 404, message: 'Conteneur 999 introuvable sur le nœud pve' };
		const fetchMock = fetchReturning(Response.json(body, { status: 404 }));

		expect(await getContainer(fetchMock, 999)).toEqual({
			online: false,
			error: 'Conteneur 999 introuvable sur le nœud pve',
			status: 404
		});
	});

	it('distingue un backend qui ne répond pas d’un backend injoignable', async () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		const timeout = new DOMException('The operation was aborted due to timeout', 'TimeoutError');
		const fetchMock = vi.fn<typeof fetch>().mockRejectedValue(timeout);

		expect(await getContainer(fetchMock, 105)).toEqual({
			online: false,
			error: 'Le backend ne répond pas',
			status: null
		});
	});
});

describe('getTaskStatus', () => {
	it('encode l’UPID, qui contient des « : », dans un seul segment d’URL', async () => {
		const fetchMock = fetchReturning(Response.json({ taskId: 'x', state: 'running', error: null }));

		await getTaskStatus(fetchMock, 'UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzstart:105:root@pam:');

		expect(fetchMock).toHaveBeenCalledWith(
			`${API}/api/proxmox/tasks/UPID%3Apve%3A0001A2B3%3A0C4D5E6F%3A6763F0A1%3Avzstart%3A105%3Aroot%40pam%3A`,
			expect.anything()
		);
	});
});
