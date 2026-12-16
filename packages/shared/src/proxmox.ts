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

// Disque ou dossier monté dans un conteneur : rootfs (« / ») ou point de montage mpN
export interface MountPointDto {
  // Clé de la config Proxmox : 'rootfs', 'mp0', 'mp1'…
  key: string;
  // Volume Proxmox (ex. 'local-lvm:vm-101-disk-0') ou dossier de l'hôte pour un bind mount (ex. '/mnt/storex')
  source: string;
  // Stockage Proxmox du volume ; null pour un bind mount (dossier ou périphérique de l'hôte)
  storage: string | null;
  // Chemin dans le conteneur
  path: string;
  readOnly: boolean;
  // Taille déclarée dans la config ; null pour un bind mount
  sizeBytes: number | null;
}

// Interface réseau déclarée (netN), avec les adresses vues dans le conteneur s'il tourne
export interface NetworkInterfaceDto {
  name: string;
  bridge: string | null;
  macAddress: string | null;
  // Configuration IPv4/IPv6 : 'dhcp', 'manual', une adresse CIDR, ou null si absente
  ipv4Config: string | null;
  ipv6Config: string | null;
  gateway: string | null;
  // Adresses effectives (CIDR) remontées par le conteneur ; vide s'il est arrêté
  addresses: string[];
}

export interface ContainerConfigDto {
  hostname: string | null;
  osType: string | null;
  arch: string | null;
  // null : pas de limite, le conteneur voit tous les cœurs de l'hôte
  cores: number | null;
  unprivileged: boolean;
  startOnBoot: boolean;
  // Options activées, ex. ['nesting', 'keyctl', 'mount=nfs;cifs']
  features: string[];
  tags: string[];
  nameserver: string | null;
  searchDomain: string | null;
  description: string | null;
}

export interface ContainerDetailDto extends ContainerSummaryDto {
  disk: UsageBytesDto;
  swap: UsageBytesDto;
  // Octets échangés depuis le démarrage du conteneur
  network: { inBytes: number; outBytes: number };
  interfaces: NetworkInterfaceDto[];
  mountPoints: MountPointDto[];
  config: ContainerConfigDto;
}

// En-tête de la page détail d'un conteneur
export type ContainerHeaderDto = Pick<ContainerDetailDto, 'id' | 'name' | 'running' | 'uptimeSeconds'>;
