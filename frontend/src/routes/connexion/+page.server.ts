import { fail, redirect } from '@sveltejs/kit';
import { login } from '#lib/server/auth.js';
import type { BackendFailure } from '#lib/server/backend.js';
import { safeRedirectTarget, setSessionCookie } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.user) redirect(303, safeRedirectTarget(url.searchParams.get('redirectTo')));
};

export const actions = {
	default: async ({ request, fetch, cookies, url }) => {
		const form = await request.formData();
		const field = (name: string) => {
			const value = form.get(name);
			return typeof value === 'string' ? value : '';
		};
		const username = field('username').trim();
		const password = field('password');
		if (!username || !password) {
			return fail(400, { username, message: 'Identifiant et mot de passe requis' });
		}

		const result = await login(fetch, username, password);
		if (!result.online) {
			return fail(result.status ?? 503, { username, message: loginErrorMessage(result) });
		}

		setSessionCookie(
			cookies,
			result.data.accessToken,
			result.data.expiresIn,
			url.protocol === 'https:'
		);
		redirect(303, safeRedirectTarget(url.searchParams.get('redirectTo')));
	}
} satisfies Actions;

/** Message affiché sous le formulaire selon la cause de l'échec. */
function loginErrorMessage({ status, error }: BackendFailure): string {
	if (status === 401) return 'Identifiant ou mot de passe incorrect';
	if (status === 429) return 'Trop de tentatives : réessayez dans une minute';
	return error;
}
