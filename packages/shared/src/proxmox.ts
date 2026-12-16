export interface UsageBytesDto {
  usedBytes: number;
  totalBytes: number;
}

export interface ContainerSummaryDto {
  id: number;
  name: string;
  running: boolean;
  cpuPercent: number;
  memory: UsageBytesDto;
  uptimeSeconds: number;
}

export interface StorageSummaryDto {
  name: string;
  type: string;
  active: boolean;
  usage: UsageBytesDto | null;
}

export interface NodeOverviewDto {
  name: string;
  cpuPercent: number;
  memory: UsageBytesDto;
  uptimeSeconds: number;
  containers: ContainerSummaryDto[];
  storages: StorageSummaryDto[];
}

// Pastille compacte d'un conteneur (nom + état)
export type ContainerBadgeDto = Pick<ContainerSummaryDto, 'id' | 'name' | 'running'>;

// En-tête de la carte nœud, sans les listes
export type NodeHeaderDto = Omit<NodeOverviewDto, 'containers' | 'storages'>;
