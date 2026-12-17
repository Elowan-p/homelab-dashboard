import type { PhysicalDiskDto, StorageDetailDto } from '@homelab/shared';
import { callBackend, type BackendResult, type Fetch } from './backend.js';

/** `GET /api/proxmox/disks` : disques physiques du nœud. */
export function getDisks(fetch: Fetch): Promise<BackendResult<PhysicalDiskDto[]>> {
	return callBackend(fetch, '/api/proxmox/disks');
}

/** `GET /api/proxmox/storages` : stockages du nœud avec leur configuration. */
export function getStorages(fetch: Fetch): Promise<BackendResult<StorageDetailDto[]>> {
	return callBackend(fetch, '/api/proxmox/storages');
}

/** Le backend attend jusqu'à 30 s la réponse de l'hôte, puis relit Proxmox. */
const REMOUNT_TIMEOUT_MS = 45_000;

/** `POST /api/proxmox/storages/:name/remount` : remonte un stockage démonté. */
export function remountStorage(fetch: Fetch, name: string): Promise<BackendResult<void>> {
	return callBackend(fetch, `/api/proxmox/storages/${encodeURIComponent(name)}/remount`, {
		method: 'POST',
		timeoutMs: REMOUNT_TIMEOUT_MS
	});
}
