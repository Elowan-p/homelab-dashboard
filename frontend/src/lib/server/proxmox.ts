import type { ContainerDetailDto, NodeOverviewDto } from '#lib/types.js';

export type BackendResult<T> =
	{ online: true; data: T } | { online: false; error: string; status: number | null };

const OVERVIEW_TIMEOUT_MS = 8_000;
const CONTAINER_TIMEOUT_MS = 12_000;

export function getProxmoxOverview(
	fetch: typeof globalThis.fetch,
	apiUrl: string
): Promise<BackendResult<NodeOverviewDto>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/overview`, OVERVIEW_TIMEOUT_MS);
}

export function getContainerDetail(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	id: number
): Promise<BackendResult<ContainerDetailDto>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/containers/${id}`, CONTAINER_TIMEOUT_MS);
}

async function requestBackend<T>(
	fetch: typeof globalThis.fetch,
	url: string,
	timeoutMs: number
): Promise<BackendResult<T>> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
		if (!res.ok) {
			return { online: false, error: await readErrorMessage(res), status: res.status };
		}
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

// Les erreurs Nest ont la forme { statusCode, message, error } ; on garde le message s'il existe
async function readErrorMessage(res: Response): Promise<string> {
	try {
		const body = (await res.json()) as { message?: unknown };
		if (typeof body.message === 'string') return body.message;
	} catch {
		// Corps vide ou non JSON : on retombe sur le code HTTP
	}
	return `Erreur ${res.status} du backend`;
}
