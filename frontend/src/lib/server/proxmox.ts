import { redirect } from '@sveltejs/kit';
import type {
	ContainerAction,
	ContainerActionResultDto,
	ContainerDetailDto,
	LoginResponseDto,
	MetricPointDto,
	MetricsTimeframe,
	NodeOverviewDto,
	PhysicalDiskDto,
	StorageDetailDto,
	TaskStatusDto,
	UpdateContainerConfigDto
} from '#lib/types.js';

export type BackendResult<T> =
	{ online: true; data: T } | { online: false; error: string; status: number | null };

const OVERVIEW_TIMEOUT_MS = 8_000;
const CONTAINER_TIMEOUT_MS = 12_000;
// Le backend fait deux appels à Proxmox (liste puis action), chacun limité à 5 s
const ACTION_TIMEOUT_MS = 12_000;
const TASK_TIMEOUT_MS = 8_000;
// Comme une action : liste des conteneurs puis écriture de la config
const CONFIG_TIMEOUT_MS = 12_000;
// Conteneur : liste puis historique, deux appels à Proxmox ; nœud : un seul
const CONTAINER_METRICS_TIMEOUT_MS = 12_000;
const NODE_METRICS_TIMEOUT_MS = 8_000;
// Un appel à Proxmox (smartctl sur chaque disque), limité à 5 s côté backend
const DISKS_TIMEOUT_MS = 8_000;
// Deux appels à Proxmox en parallèle : état du nœud et configuration
const STORAGES_TIMEOUT_MS = 8_000;
// Le hash scrypt prend environ 0,3 s côté backend
const LOGIN_TIMEOUT_MS = 8_000;

export function getProxmoxOverview(
	fetch: typeof globalThis.fetch,
	apiUrl: string
): Promise<BackendResult<NodeOverviewDto>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/overview`, OVERVIEW_TIMEOUT_MS);
}

export function getDisks(
	fetch: typeof globalThis.fetch,
	apiUrl: string
): Promise<BackendResult<PhysicalDiskDto[]>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/disks`, DISKS_TIMEOUT_MS);
}

export function getStorages(
	fetch: typeof globalThis.fetch,
	apiUrl: string
): Promise<BackendResult<StorageDetailDto[]>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/storages`, STORAGES_TIMEOUT_MS);
}

export function getContainerDetail(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	id: number
): Promise<BackendResult<ContainerDetailDto>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/containers/${id}`, CONTAINER_TIMEOUT_MS);
}

export function getContainerMetrics(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	id: number,
	timeframe: MetricsTimeframe
): Promise<BackendResult<MetricPointDto[]>> {
	return requestBackend(
		fetch,
		`${apiUrl}/api/proxmox/containers/${id}/metrics?timeframe=${timeframe}`,
		CONTAINER_METRICS_TIMEOUT_MS
	);
}

export function getNodeMetrics(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	timeframe: MetricsTimeframe
): Promise<BackendResult<MetricPointDto[]>> {
	return requestBackend(
		fetch,
		`${apiUrl}/api/proxmox/node/metrics?timeframe=${timeframe}`,
		NODE_METRICS_TIMEOUT_MS
	);
}

export function runContainerAction(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	id: number,
	action: ContainerAction
): Promise<BackendResult<ContainerActionResultDto>> {
	return requestBackend(
		fetch,
		`${apiUrl}/api/proxmox/containers/${id}/actions`,
		ACTION_TIMEOUT_MS,
		{
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ action })
		}
	);
}

// Le corps ne contient que les champs modifiés : il est construit ici, côté serveur SvelteKit
export function updateContainerConfig(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	id: number,
	update: UpdateContainerConfigDto
): Promise<BackendResult<void>> {
	return requestBackend(fetch, `${apiUrl}/api/proxmox/containers/${id}/config`, CONFIG_TIMEOUT_MS, {
		method: 'PUT',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(update)
	});
}

export function getTaskStatus(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	taskId: string
): Promise<BackendResult<TaskStatusDto>> {
	// L'UPID contient des « : » (et parfois un « @ ») : on l'encode pour qu'il tienne dans un seul segment d'URL
	return requestBackend(
		fetch,
		`${apiUrl}/api/proxmox/tasks/${encodeURIComponent(taskId)}`,
		TASK_TIMEOUT_MS
	);
}

// Le seul appel qui part sans jeton : un 401 y veut dire « mauvais identifiants », pas « session expirée »
export function login(
	fetch: typeof globalThis.fetch,
	apiUrl: string,
	username: string,
	password: string
): Promise<BackendResult<LoginResponseDto>> {
	return fetchBackend(fetch, `${apiUrl}/api/auth/login`, LOGIN_TIMEOUT_MS, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ username, password })
	});
}

async function requestBackend<T>(
	fetch: typeof globalThis.fetch,
	url: string,
	timeoutMs: number,
	init: RequestInit = {}
): Promise<BackendResult<T>> {
	const result = await fetchBackend<T>(fetch, url, timeoutMs, init);
	// Jeton refusé par le backend : handleFetch a effacé le cookie, on renvoie vers la connexion
	if (!result.online && result.status === 401) redirect(303, '/connexion');
	return result;
}

async function fetchBackend<T>(
	fetch: typeof globalThis.fetch,
	url: string,
	timeoutMs: number,
	init: RequestInit = {}
): Promise<BackendResult<T>> {
	try {
		const res = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
		if (!res.ok) {
			return { online: false, error: await readErrorMessage(res), status: res.status };
		}
		// 204 : réussite sans corps à lire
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
