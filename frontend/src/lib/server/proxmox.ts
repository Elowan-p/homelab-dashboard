import type {
	ContainerAction,
	ContainerActionResultDto,
	ContainerDetailDto,
	NodeOverviewDto,
	TaskStatusDto
} from '#lib/types.js';

export type BackendResult<T> =
	{ online: true; data: T } | { online: false; error: string; status: number | null };

const OVERVIEW_TIMEOUT_MS = 8_000;
const CONTAINER_TIMEOUT_MS = 12_000;
// Le backend fait deux appels à Proxmox (liste puis action), chacun limité à 5 s
const ACTION_TIMEOUT_MS = 12_000;
const TASK_TIMEOUT_MS = 8_000;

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

async function requestBackend<T>(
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
