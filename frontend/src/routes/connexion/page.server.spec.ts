import type { Cookies } from '@sveltejs/kit';
import { describe, expect, it, vi } from 'vitest';
import { SESSION_COOKIE } from '#lib/server/session.js';
import { actions } from './+page.server.js';

vi.mock('$app/env/private', () => ({ API_URL: 'http://backend.test' }));

type ActionEvent = Parameters<typeof actions.default>[0];

function submit(fetch: typeof globalThis.fetch, fields: Record<string, string>, url: string) {
	const body = new FormData();
	for (const [key, value] of Object.entries(fields)) body.set(key, value);
	const cookies = { set: vi.fn(), delete: vi.fn(), get: vi.fn() };
	const event = {
		fetch,
		cookies: cookies as unknown as Cookies,
		url: new URL(url),
		request: new Request(url, { method: 'POST', body })
	} as unknown as ActionEvent;
	return { cookies, run: () => actions.default(event) };
}

const credentials = { username: 'admin', password: 'le-bon-mot-de-passe' };

describe('connexion', () => {
	it('pose le cookie de session puis renvoie vers la page demandée', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				Response.json({ accessToken: 'jwt', expiresIn: 43_200, username: 'admin' })
			);
		const { cookies, run } = submit(
			fetchMock,
			credentials,
			'https://dash.test/connexion?redirectTo=%2Fconteneurs%2F105'
		);

		await expect(run()).rejects.toMatchObject({ status: 303, location: '/conteneurs/105' });
		expect(fetchMock).toHaveBeenCalledWith(
			'http://backend.test/api/auth/login',
			expect.objectContaining({ method: 'POST', body: JSON.stringify(credentials) })
		);
		expect(cookies.set).toHaveBeenCalledWith(SESSION_COOKIE, 'jwt', {
			path: '/',
			httpOnly: true,
			sameSite: 'lax',
			secure: true,
			maxAge: 43_200
		});
	});

	it('n’envoie pas vers un autre site après la connexion', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ accessToken: 'jwt', expiresIn: 60, username: 'admin' }));
		const { run } = submit(
			fetchMock,
			credentials,
			'http://dash.test/connexion?redirectTo=%2F%2Fevil.test'
		);

		await expect(run()).rejects.toMatchObject({ location: '/' });
	});

	it('refuse de mauvais identifiants sans poser de cookie ni renvoyer le mot de passe', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(
				Response.json({ message: 'Identifiant ou mot de passe incorrect' }, { status: 401 })
			);
		const { cookies, run } = submit(fetchMock, credentials, 'http://dash.test/connexion');

		const result = await run();
		expect(result).toMatchObject({
			status: 401,
			data: { username: 'admin', message: 'Identifiant ou mot de passe incorrect' }
		});
		expect(JSON.stringify(result)).not.toContain(credentials.password);
		expect(cookies.set).not.toHaveBeenCalled();
	});

	it('explique le blocage après trop de tentatives', async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValue(Response.json({ message: 'ThrottlerException' }, { status: 429 }));
		const { run } = submit(fetchMock, credentials, 'http://dash.test/connexion');

		expect(await run()).toMatchObject({
			status: 429,
			data: { message: 'Trop de tentatives : réessayez dans une minute' }
		});
	});

	it('refuse un formulaire incomplet sans appeler le backend', async () => {
		const fetchMock = vi.fn<typeof fetch>();
		const { run } = submit(fetchMock, { username: 'admin' }, 'http://dash.test/connexion');

		expect(await run()).toMatchObject({ status: 400 });
		expect(fetchMock).not.toHaveBeenCalled();
	});
});
