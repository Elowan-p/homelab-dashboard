import { API_URL } from '$app/env/private';
import { fail, redirect } from '@sveltejs/kit';
import { login } from '#lib/server/proxmox.js';
import { safeRedirectTarget, setSessionCookie } from '#lib/server/session.js';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
	// Déjà connecté : rien à faire ici
	if (locals.user) redirect(303, safeRedirectTarget(url.searchParams.get('redirectTo')));
};

// Form action : SvelteKit refuse les POST venus d'une autre origine (CSRF)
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

		const result = await login(fetch, API_URL, username, password);
		if (!result.online) {
			// On ne renvoie jamais le mot de passe dans la réponse, seulement l'identifiant pour pré-remplir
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

function loginErrorMessage({ status, error }: { status: number | null; error: string }): string {
	if (status === 401) return 'Identifiant ou mot de passe incorrect';
	if (status === 429) return 'Trop de tentatives : réessayez dans une minute';
	return error;
}
