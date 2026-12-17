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
