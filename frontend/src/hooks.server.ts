import { API_URL } from '$app/env/private';
import { json, redirect } from '@sveltejs/kit';
import type { Handle, HandleFetch } from '@sveltejs/kit/hooks';
import {
	clearSessionCookie,
	LOGIN_PATH,
	loginUrl,
	readSession,
	SESSION_COOKIE
} from '#lib/server/session.js';

const BACKEND_ORIGIN = new URL(API_URL).origin;

// Toutes les pages exigent une session, sauf la connexion
const isPublic = (pathname: string) => pathname === LOGIN_PATH;

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const user = readSession(token);
	if (token && !user) clearSessionCookie(event.cookies); // expiré ou illisible

	event.locals.user = user;
	event.locals.token = user ? (token ?? null) : null;

	if (!user && !isPublic(event.url.pathname)) {
		// Le suivi des tâches est appelé par fetch() depuis la page : une erreur JSON plutôt qu'une page HTML
		if (event.url.pathname.startsWith('/taches/')) {
			return json({ message: 'Session expirée : reconnectez-vous' }, { status: 401 });
		}
		redirect(303, event.request.method === 'GET' ? loginUrl(event.url) : LOGIN_PATH);
	}

	return resolve(event);
};

// Ajoute le jeton aux appels vers le backend, et seulement vers lui
export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
	const toBackend = new URL(request.url).origin === BACKEND_ORIGIN;
	if (toBackend && event.locals.token) {
		request.headers.set('authorization', `Bearer ${event.locals.token}`);
	}

	const response = await fetch(request);
	// Jeton refusé (secret changé, compte renommé…) : on l'oublie, requestBackend renvoie vers la connexion
	if (toBackend && response.status === 401) clearSessionCookie(event.cookies);
	return response;
};
