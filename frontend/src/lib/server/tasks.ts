import type { TaskStatusDto } from '@homelab/shared';
import { callBackend, type BackendResult, type Fetch } from './backend.js';

/**
 * `GET /api/proxmox/tasks/:taskId` : état d'une tâche Proxmox.
 *
 * @param taskId - UPID renvoyé par `runContainerAction`. Il contient des « : »,
 * d'où l'encodage en un seul segment d'URL.
 */
export function getTaskStatus(fetch: Fetch, taskId: string): Promise<BackendResult<TaskStatusDto>> {
	return callBackend(fetch, `/api/proxmox/tasks/${encodeURIComponent(taskId)}`);
}
