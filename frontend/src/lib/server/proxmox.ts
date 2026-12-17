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
const ACTION_TIMEOUT_MS = 12_000;
const TASK_TIMEOUT_MS = 8_000;
const CONFIG_TIMEOUT_MS = 12_000;
const CONTAINER_METRICS_TIMEOUT_MS = 12_000;
const NODE_METRICS_TIMEOUT_MS = 8_000;
const DISKS_TIMEOUT_MS = 8_000;
const STORAGES_TIMEOUT_MS = 8_000;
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
	return requestBackend(
		fetch,
		`${apiUrl}/api/proxmox/tasks/${encodeURIComponent(taskId)}`,
		TASK_TIMEOUT_MS
	);
}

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

async function readErrorMessage(res: Response): Promise<string> {
	const body = (await res.json().catch(() => null)) as { message?: unknown } | null;
	return typeof body?.message === 'string' ? body.message : `Erreur ${res.status} du backend`;
}
