import { describe, expect, it, vi } from 'vitest';
import type { TaskStatusDto } from '@homelab/shared';
import { waitForTask } from './tasks.js';

const URL = '/taches/UPID%3Apve%3A1';
const noSleep = () => Promise.resolve();

const task = (state: TaskStatusDto['state'], error: string | null = null) =>
	Response.json({ taskId: 'UPID:pve:1', state, error } satisfies TaskStatusDto);

describe('waitForTask', () => {
	it('interroge la tâche jusqu’à ce qu’elle réussisse', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(task('running'))
			.mockResolvedValueOnce(task('running'))
			.mockResolvedValueOnce(task('ok'));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep })).toEqual({ state: 'ok' });
		expect(fetchMock).toHaveBeenCalledTimes(3);
		expect(fetchMock).toHaveBeenCalledWith(URL, { cache: 'no-store' });
	});

	it('s’arrête quand la session a expiré en cours de suivi', async () => {
		const loginPage = new Response('<html></html>', { status: 200 });
		Object.defineProperty(loginPage, 'redirected', { value: true });

		expect(
			await waitForTask(vi.fn<typeof fetch>().mockResolvedValue(loginPage), URL, { sleep: noSleep })
		).toEqual({ state: 'error', message: 'Session expirée : reconnectez-vous' });
	});

	it('remonte le message de Proxmox quand la tâche échoue', async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(task('error', 'CT is locked'));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep })).toEqual({
			state: 'error',
			message: 'CT is locked'
		});
	});

	it('s’arrête au bout du nombre d’essais prévu', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockImplementation(() => Promise.resolve(task('running')));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep, maxAttempts: 3 })).toEqual({
			state: 'timeout'
		});
		expect(fetchMock).toHaveBeenCalledTimes(3);
	});

	it('reprend le message d’erreur du serveur quand le suivi échoue', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ message: 'Proxmox injoignable' }, { status: 503 }));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep })).toEqual({
			state: 'error',
			message: 'Proxmox injoignable'
		});
	});

	it('s’arrête sur une erreur quand la réponse n’a pas la forme d’une tâche', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ taskId: 'UPID:pve:1', state: 'done' }));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep })).toEqual({
			state: 'error',
			message: 'Suivi impossible : réponse inattendue du dashboard'
		});
		expect(fetchMock).toHaveBeenCalledTimes(1);
	});

	it('donne un message générique quand l’erreur de suivi n’a pas de corps JSON', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(new Response('<html>Bad Gateway</html>', { status: 502 }));

		expect(await waitForTask(fetchMock, URL, { sleep: noSleep })).toEqual({
			state: 'error',
			message: 'Suivi impossible (erreur 502)'
		});
	});
});
