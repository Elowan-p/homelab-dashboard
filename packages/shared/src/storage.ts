import type { UsageBytesDto } from './common.ts';

/** Stockage Proxmox (local, NFS, ZFS…) vu depuis le nœud. */
export interface StorageSummaryDto {
  name: string;
  /** Type de stockage Proxmox : `dir`, `zfspool`, `nfs`… */
  type: string;
  /** `false` si Proxmox n'arrive pas à y accéder (disque absent, partage injoignable). */
  active: boolean;
  /** Occupation, `null` quand Proxmox ne la connaît pas (stockage inactif). */
  usage: UsageBytesDto | null;
}

/** Stockage avec sa configuration (`GET /api/proxmox/storages`). */
export interface StorageDetailDto extends StorageSummaryDto {
  /** `false` si le stockage est désactivé dans Proxmox. */
  enabled: boolean;
  /** Répertoire ou point de montage du stockage, `null` s'il n'en a pas (LVM, ZFS…). */
  path: string | null;
  /** `true` si Proxmox doit vérifier que `path` est bien un point de montage. */
  isMountpoint: boolean;
  /**
   * `true` si le dashboard peut le remonter : point de montage activé mais
   * démonté, et remontage par SSH configuré (`POST …/storages/:name/remount`).
   */
  remountable: boolean;
  /** Types de contenu admis : `images`, `rootdir`, `backup`… */
  content: string[];
}

/** Technologie d'un disque physique. Un NVMe est classé `ssd`. */
export type DiskKind = 'ssd' | 'hdd' | 'usb' | 'unknown';

/** Résultat du test SMART : `warning` pour tout autre résultat que « réussi ». */
export type DiskHealth = 'ok' | 'warning' | 'unknown';

/** Disque physique du nœud (`GET /api/proxmox/disks`). */
export interface PhysicalDiskDto {
  /** Chemin du périphérique : `/dev/sda`, `/dev/nvme0n1`… */
  devPath: string;
  model: string | null;
  serial: string | null;
  sizeBytes: number;
  kind: DiskKind;
  health: DiskHealth;
  /** Usure d'un SSD, de 0 (neuf) à 100, `null` si inconnue. */
  wearPercent: number | null;
  /** Utilisation selon Proxmox (`LVM`, `ZFS`, `partitions`…), `null` si libre. */
  usedBy: string | null;
}
