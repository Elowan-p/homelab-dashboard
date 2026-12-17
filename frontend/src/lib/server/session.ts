import type { Cookies } from '@sveltejs/kit';

export const SESSION_COOKIE = 'homelab_session';

export const LOGIN_PATH = '/connexion';

export interface SessionUser {
	username: string;
}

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

export function safeRedirectTarget(target: string | null | undefined): string {
	if (!target || !target.startsWith('/') || target.startsWith('//') || target.startsWith('/\\')) {
		return '/';
	}
	return target.startsWith(LOGIN_PATH) ? '/' : target;
}

export function loginUrl(from: URL): string {
	const target = from.pathname + from.search;
	return target === '/' ? LOGIN_PATH : `${LOGIN_PATH}?redirectTo=${encodeURIComponent(target)}`;
}
