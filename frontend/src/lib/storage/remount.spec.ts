import { describe, expect, it, vi } from 'vitest';
import { requestRemount } from './remount.js';

const URL = '/stockage/STOREX/remonter';

describe('requestRemount', () => {
	it('envoie un POST et réussit sur un 204', async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(new Response(null, { status: 204 }))
		);

		expect(await requestRemount(fetchMock, URL)).toEqual({ ok: true });
		expect(fetchMock).toHaveBeenCalledWith(URL, { method: 'POST' });
	});

	it('reprend le message du backend, par exemple un disque absent', async () => {
		const fetchMock = vi.fn<typeof fetch>(() =>
			Promise.resolve(
				Response.json(
					{ message: 'Montage de /mnt/storex impossible : special device does not exist.' },
					{ status: 502 }
				)
			)
		);

		expect(await requestRemount(fetchMock, URL)).toEqual({
			ok: false,
			message: 'Montage de /mnt/storex impossible : special device does not exist.'
		});
	});

	it('signale une session expirée et un dashboard injoignable', async () => {
		const expired = vi.fn<typeof fetch>(() =>
			Promise.resolve(Response.json({ message: 'x' }, { status: 401 }))
		);
		expect(await requestRemount(expired, URL)).toMatchObject({
			message: 'Session expirée : reconnectez-vous'
		});

		const down = vi.fn<typeof fetch>(() => Promise.reject(new TypeError('Failed to fetch')));
		expect(await requestRemount(down, URL)).toEqual({
			ok: false,
			message: 'Dashboard injoignable'
		});
	});
});
