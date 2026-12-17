/**
 * Appel générique au backend NestJS, utilisé par les fichiers `auth.ts`,
 * `node.ts`, `containers.ts`, `storage.ts` et `tasks.ts` de ce dossier.
 *
 * Aucun appel ne lève d'exception en cas d'échec réseau ou HTTP : chacun
 * renvoie un {@link BackendResult} que la page affiche.
 *
 * Le JWT de la session est ajouté à chaque requête par `handleFetch`
 * (`hooks.server.ts`) : il faut donc passer le `fetch` fourni par SvelteKit.
 *
 * @packageDocumentation
 */
import { API_URL } from '$app/env/private';
import { redirect } from '@sveltejs/kit';
import type { ServiceOfflineDto, ServiceOnlineDto } from '@homelab/shared';
import { readErrorMessage } from '#lib/http.js';

/**
 * Échec d'un appel au backend : le message d'erreur, plus le statut HTTP
 * (`null` si le backend n'a pas répondu), pour réagir selon le cas (401, 429…).
 */
export type BackendFailure = ServiceOfflineDto & { status: number | null };

/**
 * Résultat d'un appel au backend, discriminé par `online`.
 *
 * @typeParam T - Type de la donnée renvoyée en cas de succès.
 */
export type BackendResult<T> = ServiceOnlineDto<T> | BackendFailure;

/** `fetch` de SvelteKit, qui ajoute le JWT de la session. */
export type Fetch = typeof globalThis.fetch;

/** Options d'un appel au backend. */
export interface BackendRequest {
	method?: 'GET' | 'POST' | 'PUT';
	/** Corps, envoyé en JSON. */
	body?: unknown;
	/** Délai au-delà duquel l'appel est abandonné (8 s par défaut). */
	timeoutMs?: number;
	/**
	 * Renvoyer vers la page de connexion si le backend répond 401 (session
	 * expirée). `true` par défaut ; `false` pour la connexion elle-même, où un
	 * 401 signifie « identifiants incorrects ».
	 */
	redirectOn401?: boolean;
}

const DEFAULT_TIMEOUT_MS = 8_000;

/**
 * Appelle le backend et transforme toute issue en {@link BackendResult}.
 *
 * Le corps d'une réponse réussie est typé par `T` sans vérification à
 * l'exécution : il vient de notre backend, qui renvoie les DTO du même package
 * partagé. Les corps d'erreur, eux, sont vérifiés par `readErrorMessage`.
 *
 * @typeParam T - Type du corps attendu en cas de succès (`void` pour un 204).
 * @param fetch - `fetch` de SvelteKit.
 * @param path - Chemin de la route, préfixe `/api` compris.
 */
export async function callBackend<T>(
	fetch: Fetch,
	path: string,
	{ method, body, timeoutMs = DEFAULT_TIMEOUT_MS, redirectOn401 = true }: BackendRequest = {}
): Promise<BackendResult<T>> {
	const url = `${API_URL}${path}`;
	const init: RequestInit = {
		method,
		signal: AbortSignal.timeout(timeoutMs),
		...(body !== undefined && {
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify(body)
		})
	};

	const result = await send<T>(fetch, url, init);
	if (redirectOn401 && !result.online && result.status === 401) redirect(303, '/connexion');
	return result;
}

async function send<T>(fetch: Fetch, url: string, init: RequestInit): Promise<BackendResult<T>> {
	try {
		const res = await fetch(url, init);
		if (!res.ok) {
			const message = await readErrorMessage(res);
			return {
				online: false,
				error: message ?? `Erreur ${res.status} du backend`,
				status: res.status
			};
		}
		if (res.status === 204) return { online: true, data: undefined as T };
		return { online: true, data: (await res.json()) as T };
	} catch (err) {
		const timedOut = err instanceof DOMException && err.name === 'TimeoutError';
		console.error(timedOut ? `Backend sans réponse (${url})` : `Backend injoignable (${url})`, err);
		return {
			online: false,
			error: timedOut ? 'Le backend ne répond pas' : 'Backend injoignable',
			status: null
		};
	}
}
