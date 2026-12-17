import { describe, expect, it, vi } from 'vitest';
import type { MetricPointDto, NodeOverviewDto, StorageDetailDto } from '#lib/types.js';
import { loadOverviewWithHistory } from './overview.js';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

const container = (id: number, running: boolean) => ({
	id,
	name: `ct${id}`,
	running,
	cpuPercent: 1,
	memory: { usedBytes: 1, totalBytes: 2 },
	uptimeSeconds: 60
});

const overview: NodeOverviewDto = {
	name: 'pve',
	cpuPercent: 3,
	memory: { usedBytes: 1, totalBytes: 2 },
	uptimeSeconds: 60,
	containers: [container(101, true), container(102, false), container(103, true)],
	storages: []
};

const point = (cpuPercent: number): MetricPointDto => ({
	time: 60_000,
	cpuPercent,
	memory: { usedBytes: 1, totalBytes: 2 },
	netInBytesPerSecond: 3,
	netOutBytesPerSecond: 4
});

const unavailable = () =>
	Response.json({ statusCode: 503, message: 'Proxmox injoignable' }, { status: 503 });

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

const run = (fetch: typeof globalThis.fetch) =>
	loadOverviewWithHistory({ fetch, depends: vi.fn() });

describe('loadOverviewWithHistory', () => {
	it('ne garde que l’heure et le CPU, pour le nœud et les conteneurs en marche', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/overview': () => Response.json(overview),
			'/api/proxmox/node/metrics': () => Response.json([point(12)]),
			'/api/proxmox/storages': () => Response.json([]),
			'/api/proxmox/containers/101/metrics': () => Response.json([point(4)]),
			'/api/proxmox/containers/103/metrics': () => Response.json([point(7)])
		});

		const data = await run(fetchMock);

		expect(data.cpuHistory).toEqual({
			node: [{ time: 60_000, cpuPercent: 12 }],
			containers: {
				101: [{ time: 60_000, cpuPercent: 4 }],
				103: [{ time: 60_000, cpuPercent: 7 }]
			}
		});
		// Le conteneur arrêté (102) n'est pas interrogé ; toutes les courbes portent sur la dernière heure
		const urls = fetchMock.mock.calls.map(([input]) => urlOf(input));
		expect(urls.some((u) => u.includes('/102/'))).toBe(false);
		expect(
			urls.filter((u) => u.includes('/metrics')).every((u) => u.endsWith('?timeframe=hour'))
		).toBe(true);
	});

	it('affiche la vue d’ensemble sans courbe quand l’historique est indisponible', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/overview': () => Response.json(overview),
			'/api/proxmox/node/metrics': unavailable,
			'/api/proxmox/storages': () => Response.json([]),
			'/api/proxmox/containers/101/metrics': unavailable,
			'/api/proxmox/containers/103/metrics': () => Response.json([point(7)])
		});

		const data = await run(fetchMock);

		expect(data.proxmox).toMatchObject({ online: true });
		expect(data.cpuHistory).toEqual({
			node: null,
			containers: { 103: [{ time: 60_000, cpuPercent: 7 }] }
		});
	});

	it('ne demande aucun historique de conteneur quand la vue d’ensemble échoue', async () => {
		const fetchMock = routedFetch({
			'/api/proxmox/overview': unavailable,
			'/api/proxmox/node/metrics': unavailable,
			'/api/proxmox/storages': unavailable
		});

		const data = await run(fetchMock);

		expect(data.proxmox).toMatchObject({ online: false });
		expect(data.cpuHistory).toEqual({ node: null, containers: {} });
	});

	describe('alertes de stockage', () => {
		const storage = (name: string, active: boolean, enabled = true): StorageDetailDto => ({
			name,
			type: 'dir',
			active,
			usage: null,
			enabled,
			path: `/mnt/${name.toLowerCase()}`,
			isMountpoint: true,
			content: ['backup']
		});

		it('signale un stockage activé devenu inactif, comme un disque USB débranché', async () => {
			const fetchMock = routedFetch({
				'/api/proxmox/overview': () => Response.json({ ...overview, containers: [] }),
				'/api/proxmox/node/metrics': () => Response.json([]),
				'/api/proxmox/storages': () =>
					Response.json([
						storage('local', true),
						storage('STOREX', false),
						storage('old', false, false)
					])
			});

			const data = await run(fetchMock);

			expect(data.storageAlerts).toEqual([{ name: 'STOREX', path: '/mnt/storex' }]);
		});

		it('affiche la page sans alerte quand les stockages ne se lisent pas', async () => {
			const fetchMock = routedFetch({
				'/api/proxmox/overview': () => Response.json({ ...overview, containers: [] }),
				'/api/proxmox/node/metrics': () => Response.json([]),
				'/api/proxmox/storages': unavailable
			});

			const data = await run(fetchMock);

			expect(data.proxmox).toMatchObject({ online: true });
			expect(data.storageAlerts).toEqual([]);
		});
	});
});
