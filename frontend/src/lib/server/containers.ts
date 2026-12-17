import type {
	ContainerAction,
	ContainerActionResultDto,
	ContainerDetailDto,
	MetricPointDto,
	MetricsTimeframe,
	UpdateContainerConfigDto
} from '@homelab/shared';
import { callBackend, type BackendResult, type Fetch } from './backend.js';

/** Proxmox lit plusieurs ressources par conteneur : on lui laisse plus de temps. */
const CONTAINER_TIMEOUT_MS = 12_000;

const containerPath = (id: number, path = '') => `/api/proxmox/containers/${id}${path}`;

/** `GET /api/proxmox/containers/:id` : détail d'un conteneur. */
export function getContainer(fetch: Fetch, id: number): Promise<BackendResult<ContainerDetailDto>> {
	return callBackend(fetch, containerPath(id), { timeoutMs: CONTAINER_TIMEOUT_MS });
}

/** `GET /api/proxmox/containers/:id/metrics` : historique d'un conteneur sur une période. */
export function getContainerMetrics(
	fetch: Fetch,
	id: number,
	timeframe: MetricsTimeframe
): Promise<BackendResult<MetricPointDto[]>> {
	return callBackend(fetch, containerPath(id, `/metrics?timeframe=${timeframe}`), {
		timeoutMs: CONTAINER_TIMEOUT_MS
	});
}

/**
 * `POST /api/proxmox/containers/:id/actions` : lance une action.
 *
 * @returns L'identifiant de la tâche, à suivre avec `getTaskStatus` (`tasks.ts`).
 */
export function runContainerAction(
	fetch: Fetch,
	id: number,
	action: ContainerAction
): Promise<BackendResult<ContainerActionResultDto>> {
	return callBackend(fetch, containerPath(id, '/actions'), {
		method: 'POST',
		body: { action },
		timeoutMs: CONTAINER_TIMEOUT_MS
	});
}

/**
 * `PUT /api/proxmox/containers/:id/config` : modifie la configuration.
 *
 * @param update - Champs modifiés seulement (voir `diffConfig`).
 */
export function updateContainerConfig(
	fetch: Fetch,
	id: number,
	update: UpdateContainerConfigDto
): Promise<BackendResult<void>> {
	return callBackend(fetch, containerPath(id, '/config'), {
		method: 'PUT',
		body: update,
		timeoutMs: CONTAINER_TIMEOUT_MS
	});
}
