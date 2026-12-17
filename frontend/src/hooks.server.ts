/**
 * Hooks serveur : contrôle de la session sur chaque requête, et ajout du JWT
 * aux appels vers le backend.
 *
 * @packageDocumentation
 */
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

/** Origine du backend : le JWT n'est envoyé qu'à elle. */
const BACKEND_ORIGIN = new URL(API_URL).origin;

const isPublic = (pathname: string) => pathname === LOGIN_PATH;

/** Routes appelées en JavaScript : suivi des tâches et remontage d'un stockage. */
const isJsonRoute = (pathname: string) =>
	pathname.startsWith('/taches/') || /^\/stockage\/[^/]+\/remonter$/.test(pathname);

/**
 * Lit la session et renvoie vers `/connexion` si elle manque ou a expiré.
 * Les routes appelées en JavaScript reçoivent un 401 JSON au lieu d'une
 * redirection.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	const user = readSession(token);
	if (token && !user) clearSessionCookie(event.cookies);

	event.locals.user = user;
	event.locals.token = user ? (token ?? null) : null;

	if (!user && !isPublic(event.url.pathname)) {
		if (isJsonRoute(event.url.pathname)) {
			return json({ message: 'Session expirée : reconnectez-vous' }, { status: 401 });
		}
		redirect(303, event.request.method === 'GET' ? loginUrl(event.url) : LOGIN_PATH);
	}

	return resolve(event);
};

/**
 * Ajoute `Authorization: Bearer <jwt>` aux appels vers le backend, et efface
 * le cookie si le backend refuse le jeton.
 */
export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
	const toBackend = new URL(request.url).origin === BACKEND_ORIGIN;
	if (toBackend && event.locals.token) {
		request.headers.set('authorization', `Bearer ${event.locals.token}`);
	}

	const response = await fetch(request);
	if (toBackend && response.status === 401) clearSessionCookie(event.cookies);
	return response;
};
