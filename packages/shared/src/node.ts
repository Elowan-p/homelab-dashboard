import type { UsageBytesDto } from './common.ts';
import type { ContainerSummaryDto } from './containers.ts';
import type { StorageSummaryDto } from './storage.ts';

/** Réponse de `GET /api/proxmox/overview` : état du nœud, ses conteneurs et ses stockages. */
export interface NodeOverviewDto {
  /** Nom du nœud Proxmox. */
  name: string;
  /** Charge CPU, de 0 à 100. */
  cpuPercent: number;
  memory: UsageBytesDto;
  uptimeSeconds: number;
  /** Conteneurs triés par VMID croissant. */
  containers: ContainerSummaryDto[];
  storages: StorageSummaryDto[];
}
