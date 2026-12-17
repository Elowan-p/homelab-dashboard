/**
 * Conversion des réponses Proxmox sur les stockages et les disques physiques
 * en DTO de `@homelab/shared`.
 *
 * Fonctions pures, sans appel réseau, testées dans `storage.presenter.spec.ts`.
 *
 * @packageDocumentation
 */
import type {
  DiskHealth,
  DiskKind,
  PhysicalDiskDto,
  StorageDetailDto,
  StorageSummaryDto,
} from '@homelab/shared';
import type {
  PveDisk,
  PveNodeStorage,
  PveStorage,
  PveStorageConfig,
} from '../proxmox/proxmox-api.types.js';
import { splitList } from '../proxmox/property-string.js';

/** Résumé d'un stockage ; `usage` est `null` quand Proxmox ne le connaît pas. */
export function presentStorage(s: PveStorage): StorageSummaryDto {
  return {
    name: s.storage,
    type: s.type,
    active: s.active === 1,
    usage:
      s.used !== undefined && s.total !== undefined
        ? { usedBytes: s.used, totalBytes: s.total }
        : null,
  };
}

/** Valeurs qui désactivent une option booléenne dans la configuration Proxmox. */
const DISABLED_VALUES = new Set(['0', 'no', 'off', 'false']);

/** `is_mountpoint` accepte `1`, `yes` ou un chemin : tout sauf une valeur de désactivation. */
function presentIsMountpoint(raw: string | number | undefined): boolean {
  if (raw === undefined) return false;
  const value = String(raw).trim().toLowerCase();
  return value !== '' && !DISABLED_VALUES.has(value);
}

/** Répertoire du stockage, `null` s'il n'en a pas (LVM, ZFS…). */
const storagePath = (config: PveStorageConfig | undefined) =>
  config?.path ?? config?.mountpoint ?? null;

/**
 * Point de montage à remonter quand le stockage est démonté : `is_mountpoint`
 * lui-même s'il donne un chemin (stockage dans un sous-dossier du disque),
 * sinon le répertoire du stockage. `null` si ce n'est pas un point de montage.
 */
export function presentMountTarget(
  config: PveStorageConfig | undefined,
): string | null {
  if (!presentIsMountpoint(config?.is_mountpoint)) return null;
  const raw = String(config?.is_mountpoint).trim();
  return raw.startsWith('/') ? raw : storagePath(config);
}

/**
 * Détail d'un stockage.
 *
 * @param storage - Stockage vu par le nœud.
 * @param config - Sa configuration, `undefined` si `/storage` ne le liste pas.
 * @param remountEnabled - `true` si le remontage par SSH est configuré.
 */
export function presentStorageDetail(
  storage: PveNodeStorage,
  config: PveStorageConfig | undefined,
  remountEnabled = false,
): StorageDetailDto {
  const summary = presentStorage(storage);
  const enabled = storage.enabled !== 0;
  return {
    ...summary,
    enabled,
    path: storagePath(config),
    isMountpoint: presentIsMountpoint(config?.is_mountpoint),
    remountable:
      remountEnabled &&
      enabled &&
      !summary.active &&
      presentMountTarget(config) !== null,
    content: splitList(storage.content ?? config?.content),
  };
}

/** Associe chaque stockage du nœud à sa configuration, par nom. */
export function presentStorageDetails(
  storages: PveNodeStorage[],
  configs: PveStorageConfig[],
  remountEnabled = false,
): StorageDetailDto[] {
  const byName = new Map(configs.map((c) => [c.storage, c]));
  return storages.map((s) =>
    presentStorageDetail(s, byName.get(s.storage), remountEnabled),
  );
}

/** Résultats SMART considérés comme sains. */
const HEALTHY = new Set(['PASSED', 'OK']);

/** Résultat SMART simplifié : `PASSED` / `OK` → `ok`, absent → `unknown`, le reste → `warning`. */
export function presentDiskHealth(raw: string | undefined): DiskHealth {
  const health = raw?.trim().toUpperCase() ?? '';
  if (HEALTHY.has(health)) return 'ok';
  if (health === '' || health === 'UNKNOWN') return 'unknown';
  return 'warning';
}

/** Technologie du disque ; un NVMe est rangé avec les SSD. */
function presentDiskKind(raw: string | undefined): DiskKind {
  switch (raw) {
    case 'ssd':
    case 'nvme':
      return 'ssd';
    case 'hdd':
    case 'usb':
      return raw;
    default:
      return 'unknown';
  }
}

/** Usure en pourcentage, à partir de la durée de vie restante donnée par Proxmox. */
function presentWear(raw: number | string | undefined): number | null {
  if (raw === undefined || raw === '') return null;
  const remaining = Number(raw);
  if (!Number.isFinite(remaining)) return null;
  return Math.min(Math.max(100 - remaining, 0), 100);
}

/** Texte nettoyé, `null` s'il est vide. */
const presentText = (raw: string | undefined) => raw?.trim() || null;

/** Disque physique ; le modèle se rabat sur le fabricant s'il est absent. */
export function presentDisk(disk: PveDisk): PhysicalDiskDto {
  return {
    devPath: disk.devpath,
    model: presentText(disk.model) ?? presentText(disk.vendor),
    serial: presentText(disk.serial),
    sizeBytes: disk.size,
    kind: presentDiskKind(disk.type),
    health: presentDiskHealth(disk.health),
    wearPercent: presentWear(disk.wearout),
    usedBy: presentText(disk.used),
  };
}

/** Disques triés par chemin, en ordre naturel (`sda`, `sdb`, …, `sdaa`). */
export const presentDisks = (disks: PveDisk[]): PhysicalDiskDto[] =>
  disks
    .map(presentDisk)
    .sort((a, b) =>
      a.devPath.localeCompare(b.devPath, 'en', { numeric: true }),
    );
