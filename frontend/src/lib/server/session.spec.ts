import { describe, expect, it } from 'vitest';
import { loginUrl, readSession, safeRedirectTarget } from './session.js';

const NOW = Date.UTC(2026, 11, 17, 10);
const jwt = (claims: object) =>
	`eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(claims)).toString('base64url')}.signature`;

describe('readSession', () => {
	it('lit le compte d’un jeton encore valable', () => {
		const token = jwt({ sub: 'admin', exp: NOW / 1000 + 60 });
		expect(readSession(token, NOW)).toEqual({ username: 'admin' });
	});

	it.each([
		['absent', undefined],
		['expiré', jwt({ sub: 'admin', exp: NOW / 1000 - 1 })],
		['sans expiration', jwt({ sub: 'admin' })],
		['sans compte', jwt({ exp: NOW / 1000 + 60 })],
		['illisible', 'pas-un-jwt'],
		['corrompu', 'a.!!!.b']
	])('ignore un jeton %s', (_label, token) => {
		expect(readSession(token, NOW)).toBeNull();
	});
});

describe('safeRedirectTarget', () => {
	it('garde une page du dashboard', () => {
		expect(safeRedirectTarget('/conteneurs/105?onglet=reseau')).toBe(
			'/conteneurs/105?onglet=reseau'
		);
	});

	it.each([
		null,
		'',
		'https://evil.test',
		'//evil.test',
		'/\\evil.test',
		'javascript:alert(1)',
		'/connexion'
	])('remplace %s par l’accueil', (target) => {
		expect(safeRedirectTarget(target)).toBe('/');
	});
});

describe('loginUrl', () => {
	it('retient la page demandée', () => {
		expect(loginUrl(new URL('http://dash.test/conteneurs/105?x=1'))).toBe(
			'/connexion?redirectTo=%2Fconteneurs%2F105%3Fx%3D1'
		);
	});

	it('ne retient pas l’accueil', () => {
		expect(loginUrl(new URL('http://dash.test/'))).toBe('/connexion');
	});
});
