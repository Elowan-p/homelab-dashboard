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
  memoryMb: number;
  swapMb: number;
  unprivileged: boolean;
  onBoot: boolean;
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

// Disques physiques et stockages (page /stockage)

/** NVMe compte comme un SSD ; un disque branché en USB est « usb » quelle que soit sa technologie */
export type DiskKind = 'ssd' | 'hdd' | 'usb' | 'unknown';

/**
 * État SMART ramené à trois valeurs. « unknown » est normal pour un disque USB :
 * la plupart des boîtiers ne transmettent pas les données SMART.
 */
export type DiskHealth = 'ok' | 'warning' | 'unknown';

export interface PhysicalDiskDto {
  /** Ex. « /dev/sda » */
  devPath: string;
  model: string | null;
  serial: string | null;
  sizeBytes: number;
  kind: DiskKind;
  health: DiskHealth;
  /** Usure en %, 0 pour un disque neuf ; null quand le disque ne la publie pas (HDD, la plupart des USB) */
  wearPercent: number | null;
  /** Ce qui occupe le disque selon Proxmox, ex. « LVM », « ZFS », « mounted » ; null s'il est libre */
  usedBy: string | null;
}

export type DiskRowDto = Pick<PhysicalDiskDto, 'devPath' | 'model' | 'sizeBytes' | 'kind' | 'health'>;

export interface StorageDetailDto extends StorageSummaryDto {
  /** Désactivé dans la configuration : inactif volontairement, pas une panne */
  enabled: boolean;
  /** Dossier sur l'hôte (dir, nfs, cifs…) ; null pour un stockage sans chemin (lvm…) */
  path: string | null;
  /** Proxmox vérifie qu'un disque est monté sur `path` avant de l'activer (option is_mountpoint) */
  isMountpoint: boolean;
  /** Types de contenu acceptés, ex. ['rootdir', 'images', 'backup'] */
  content: string[];
}

export type StorageAlertDto = Pick<StorageDetailDto, 'name' | 'path'>;
