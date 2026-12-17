import { describe, expect, it, vi } from 'vitest';
import type { StorageDetailDto } from '@homelab/shared';
import { load } from './+layout.server.js';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

type LoadEvent = Parameters<typeof load>[0];

const user = { username: 'admin' };

const runLoad = (fetch: typeof globalThis.fetch, loggedIn = true) =>
	load({
		locals: { user: loggedIn ? user : null, token: loggedIn ? 'jwt' : null },
		fetch,
		depends: vi.fn()
	} as unknown as LoadEvent);

const storage = (name: string, active: boolean, enabled = true): StorageDetailDto => ({
	name,
	type: 'dir',
	active,
	usage: null,
	enabled,
	path: `/mnt/${name.toLowerCase()}`,
	isMountpoint: true,
	remountable: !active && enabled,
	content: []
});

describe('alertes de stockage du layout', () => {
	it('signale un disque démonté sur toutes les pages, mais pas un stockage désactivé', async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(
				Response.json([
					storage('local', true),
					storage('STOREX', false),
					storage('old', false, false)
				])
			)
		);

		const data = await runLoad(fetchMock);

		expect(data).toEqual({
			user,
			storageAlerts: [
				{ name: 'STOREX', path: '/mnt/storex', remountable: true, problem: 'unmounted' }
			]
		});
	});

	it('n’affiche aucune alerte quand les stockages ne se lisent pas', async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(
				Response.json({ statusCode: 503, message: 'Proxmox injoignable' }, { status: 503 })
			)
		);

		expect(await runLoad(fetchMock)).toMatchObject({ storageAlerts: [] });
	});

	it('n’appelle pas le backend sans session (page de connexion)', async () => {
		const fetchMock = vi.fn<typeof fetch>();

		expect(await runLoad(fetchMock, false)).toEqual({ user: null, storageAlerts: [] });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
