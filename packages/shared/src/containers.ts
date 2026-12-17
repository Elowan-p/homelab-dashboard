import type { UsageBytesDto } from './common.ts';
import { isOneOf } from './guards.ts';
import type { TaskStatusDto } from './tasks.ts';

/** Conteneur LXC tel qu'il apparaît dans la liste du nœud. */
export interface ContainerSummaryDto {
  /** VMID Proxmox du conteneur. */
  id: number;
  name: string;
  running: boolean;
  /** Charge CPU, de 0 à 100. */
  cpuPercent: number;
  memory: UsageBytesDto;
  /** Temps écoulé depuis le démarrage, 0 si le conteneur est arrêté. */
  uptimeSeconds: number;
}

/** Réponse de `GET /api/proxmox/containers/:id` : tout ce qu'affiche la page d'un conteneur. */
export interface ContainerDetailDto extends ContainerSummaryDto {
  disk: UsageBytesDto;
  swap: UsageBytesDto;
  /** Octets reçus et envoyés depuis le démarrage. */
  network: { inBytes: number; outBytes: number };
  interfaces: NetworkInterfaceDto[];
  mountPoints: MountPointDto[];
  config: ContainerConfigDto;
}

/** Point de montage d'un conteneur : `rootfs` ou `mp0`, `mp1`… */
export interface MountPointDto {
  /** Clé Proxmox : `rootfs`, `mp0`… */
  key: string;
  /** Volume (`local-lvm:vm-105-disk-0`) ou chemin de l'hôte (`/mnt/data`). */
  source: string;
  /** Stockage Proxmox du volume, `null` pour un chemin de l'hôte. */
  storage: string | null;
  /** Chemin dans le conteneur. */
  path: string;
  readOnly: boolean;
  /** Taille déclarée, `null` si Proxmox ne la donne pas (chemin de l'hôte). */
  sizeBytes: number | null;
}

/** Interface réseau d'un conteneur : sa configuration et ses adresses réelles. */
export interface NetworkInterfaceDto {
  /** Nom dans le conteneur (`eth0`). */
  name: string;
  /** Pont de l'hôte (`vmbr0`). */
  bridge: string | null;
  macAddress: string | null;
  /** Configuration IPv4 : `dhcp` ou une adresse CIDR. */
  ipv4Config: string | null;
  /** Configuration IPv6 : `auto`, `dhcp` ou une adresse CIDR. */
  ipv6Config: string | null;
  gateway: string | null;
  /** Adresses relevées dans le conteneur démarré, sans les adresses link-local. */
  addresses: string[];
}

/** Configuration d'un conteneur (fichier `/etc/pve/lxc/<vmid>.conf`). */
export interface ContainerConfigDto {
  hostname: string | null;
  /** Distribution : `debian`, `alpine`… */
  osType: string | null;
  arch: string | null;
  /** Nombre de cœurs alloués, `null` si le conteneur peut utiliser tous ceux de l'hôte. */
  cores: number | null;
  memoryMb: number;
  swapMb: number;
  unprivileged: boolean;
  /** Démarrage automatique avec l'hôte. */
  onBoot: boolean;
  /** Options LXC activées (`nesting`, `keyctl=1`…). */
  features: string[];
  tags: string[];
  nameserver: string | null;
  searchDomain: string | null;
  /** Notes libres saisies dans Proxmox. */
  description: string | null;
}

/** Actions de cycle de vie qu'on peut lancer sur un conteneur LXC. */
export const CONTAINER_ACTIONS = ['start', 'shutdown', 'stop', 'reboot'] as const;

/**
 * Action sur un conteneur : `shutdown` demande un arrêt propre au système,
 * `stop` le coupe immédiatement.
 */
export type ContainerAction = (typeof CONTAINER_ACTIONS)[number];

/**
 * Vérifie qu'une valeur reçue (corps de requête, formulaire) est une action connue.
 *
 * @param value - Valeur à tester.
 * @returns `true` si `value` est l'une des {@link CONTAINER_ACTIONS}.
 */
export function isContainerAction(value: unknown): value is ContainerAction {
  return isOneOf(CONTAINER_ACTIONS, value);
}

/**
 * Liste les actions possibles selon l'état du conteneur : on ne démarre pas
 * un conteneur déjà démarré, et on n'arrête pas un conteneur déjà arrêté.
 *
 * @param running - `true` si le conteneur est démarré.
 * @returns Les actions proposées dans l'interface et acceptées par l'API.
 */
export function allowedActions(running: boolean): ContainerAction[] {
  return running ? ['shutdown', 'stop', 'reboot'] : ['start'];
}

/**
 * Réponse de `POST /api/proxmox/containers/:id/actions` : l'identifiant de la
 * tâche Proxmox à suivre avec `GET /api/proxmox/tasks/:taskId`.
 */
export type ContainerActionResultDto = Pick<TaskStatusDto, 'taskId'>;

/** Champs de la configuration d'un conteneur que le dashboard sait modifier. */
export type EditableContainerConfigDto = Pick<
  ContainerConfigDto,
  'cores' | 'memoryMb' | 'swapMb' | 'onBoot' | 'description'
>;

/**
 * Corps de `PUT /api/proxmox/containers/:id/config` : seuls les champs présents
 * sont modifiés. `null` sur `cores` ou `description` supprime la valeur côté
 * Proxmox (tous les cœurs de l'hôte, notes vides).
 */
export type UpdateContainerConfigDto = Partial<EditableContainerConfigDto>;

/**
 * Bornes des champs modifiables, partagées par la validation du backend et
 * par les attributs `min` / `max` du formulaire.
 */
export const CONTAINER_CONFIG_LIMITS = {
  cores: { min: 1, max: 64 },
  memoryMb: { min: 64, max: 65_536 },
  swapMb: { min: 0, max: 65_536 },
  descriptionMaxLength: 8_192,
} as const;
