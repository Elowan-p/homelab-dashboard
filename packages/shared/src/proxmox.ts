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

export type ContainerBadgeDto = Pick<ContainerSummaryDto, 'id' | 'name' | 'running'>;

export type NodeHeaderDto = Omit<NodeOverviewDto, 'containers' | 'storages'>;

export interface MountPointDto {
  key: string;
  source: string;
  storage: string | null;
  path: string;
  readOnly: boolean;
  sizeBytes: number | null;
}

export interface NetworkInterfaceDto {
  name: string;
  bridge: string | null;
  macAddress: string | null;
  ipv4Config: string | null;
  ipv6Config: string | null;
  gateway: string | null;
  addresses: string[];
}

export interface ContainerConfigDto {
  hostname: string | null;
  osType: string | null;
  arch: string | null;
  cores: number | null;
  unprivileged: boolean;
  startOnBoot: boolean;
  features: string[];
  tags: string[];
  nameserver: string | null;
  searchDomain: string | null;
  description: string | null;
}

export interface ContainerDetailDto extends ContainerSummaryDto {
  disk: UsageBytesDto;
  swap: UsageBytesDto;
  network: { inBytes: number; outBytes: number };
  interfaces: NetworkInterfaceDto[];
  mountPoints: MountPointDto[];
  config: ContainerConfigDto;
}

export type ContainerHeaderDto = Pick<ContainerDetailDto, 'id' | 'name' | 'running' | 'uptimeSeconds'>;
