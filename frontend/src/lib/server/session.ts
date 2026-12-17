/**
 * Session du dashboard : le JWT délivré par le backend, gardé dans un cookie
 * `httpOnly` inaccessible au JavaScript de la page.
 *
 * @packageDocumentation
 */
import type { Cookies } from '@sveltejs/kit';

/** Nom du cookie de session. */
export const SESSION_COOKIE = 'homelab_session';

/** Seule page accessible sans session. */
export const LOGIN_PATH = '/connexion';

/** Utilisateur connecté, lu dans le JWT. */
export interface SessionUser {
	username: string;
}

/**
 * Lit l'utilisateur et l'expiration du JWT, sans vérifier sa signature :
 * c'est le backend qui la vérifie à chaque appel. Sert seulement à savoir
 * s'il faut renvoyer vers la page de connexion.
 *
 * @param token - Valeur du cookie de session.
 * @param now - Heure courante en millisecondes, remplaçable dans les tests.
 * @returns L'utilisateur, ou `null` si le jeton est absent, malformé ou expiré.
 */
export function readSession(token: string | undefined, now = Date.now()): SessionUser | null {
	const payload = token?.split('.')[1];
	if (!payload) return null;
	try {
		const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
			sub?: unknown;
			exp?: unknown;
		};
		if (typeof claims.sub !== 'string' || typeof claims.exp !== 'number') return null;
		if (claims.exp * 1000 <= now) return null;
		return { username: claims.sub };
	} catch {
		return null;
	}
}

/**
 * Enregistre le JWT dans le cookie de session.
 *
 * @param expiresInSeconds - Durée de validité du jeton, reprise pour le cookie.
 * @param secure - `true` en HTTPS, pour ne jamais envoyer le cookie en clair.
 */
export function setSessionCookie(
	cookies: Cookies,
	token: string,
	expiresInSeconds: number,
	secure: boolean
) {
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure,
		maxAge: expiresInSeconds
	});
}

/** Supprime le cookie de session (déconnexion ou jeton refusé). */
export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/**
 * Valide la page où revenir après la connexion. Seuls les chemins internes
 * sont acceptés, pour qu'un lien piégé ne renvoie pas vers un autre site.
 *
 * @param target - Valeur de `?redirectTo=`.
 * @returns Le chemin, ou `/` s'il est absent ou suspect.
 */
export function safeRedirectTarget(target: string | null | undefined): string {
	if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
		return '/';
	}
	return target.startsWith(LOGIN_PATH) ? '/' : target;
}

/** URL de la page de connexion, qui mémorise la page demandée. */
export function loginUrl(from: URL): string {
	const target = from.pathname + from.search;
	return target === '/' ? LOGIN_PATH : `${LOGIN_PATH}?redirectTo=${encodeURIComponent(target)}`;
}
