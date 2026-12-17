import type { Cookies } from '@sveltejs/kit';

// Le JWT du backend vit dans ce cookie httpOnly : le JavaScript de la page ne peut pas le lire
export const SESSION_COOKIE = 'homelab_session';

export const LOGIN_PATH = '/connexion';

export interface SessionUser {
	username: string;
}

/**
 * Lit le compte et l'expiration du jeton, SANS vérifier sa signature : seul le backend détient
 * le secret et vérifie le jeton à chaque appel. Un faux jeton passe donc ce contrôle, mais
 * n'obtient aucune donnée : le backend répond 401 et requestBackend renvoie vers la connexion.
 * Ce contrôle sert seulement à rediriger tôt un visiteur sans session (ou expirée) et à afficher le nom.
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

export function setSessionCookie(
	cookies: Cookies,
	token: string,
	expiresInSeconds: number,
	// Secure seulement en HTTPS : en HTTP sur le réseau local, le navigateur refuserait le cookie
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

export function clearSessionCookie(cookies: Cookies) {
	cookies.delete(SESSION_COOKIE, { path: '/' });
}

/** Page où revenir après la connexion. Refuse toute URL externe (« //site », « https:// », « /\site »). */
export function safeRedirectTarget(target: string | null | undefined): string {
	if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
		return '/';
	}
	return target.startsWith(LOGIN_PATH) ? '/' : target;
}

/** Page de connexion, avec la page demandée pour y revenir ensuite. */
export function loginUrl(from: URL): string {
	const target = from.pathname + from.search;
	return target === '/' ? LOGIN_PATH : `${LOGIN_PATH}?redirectTo=${encodeURIComponent(target)}`;
}
