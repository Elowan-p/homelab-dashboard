import { redirect } from '@sveltejs/kit';
import { clearSessionCookie, LOGIN_PATH } from '#lib/server/session.js';
import type { RequestHandler } from './$types';

// POST seulement (formulaire de la barre du haut) : un simple lien ou une image ne peut pas déconnecter.
// Le jeton reste valable côté backend jusqu'à son expiration (AUTH_SESSION_TTL), mais le navigateur l'oublie.
export const POST: RequestHandler = ({ cookies }) => {
	clearSessionCookie(cookies);
	redirect(303, LOGIN_PATH);
};
