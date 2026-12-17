/**
 * Alertes et libellés de la page Stockage.
 *
 * @packageDocumentation
 */
import type { DiskHealth, DiskKind, StorageDetailDto } from '@homelab/shared';

/** Stockage activé mais inaccessible, signalé par le bandeau d'alerte. */
export type StorageAlert = Pick<StorageDetailDto, 'name' | 'path'>;

/**
 * Stockages activés mais inaccessibles (disque débranché, partage injoignable),
 * signalés par un bandeau en haut des pages.
 */
export function storageAlerts(storages: StorageDetailDto[]): StorageAlert[] {
	return storages.filter((s) => s.enabled && !s.active).map(({ name, path }) => ({ name, path }));
}

/** Libellé de chaque technologie de disque. */
export const DISK_KIND_LABELS: Record<DiskKind, string> = {
	ssd: 'SSD',
	hdd: 'HDD',
	usb: 'USB',
	unknown: 'Type inconnu'
};

/** Libellé de chaque résultat SMART. */
export const DISK_HEALTH_LABELS: Record<DiskHealth, string> = {
	ok: 'SMART OK',
	warning: 'SMART en alerte',
	unknown: 'SMART indisponible'
};

const CONTENT_LABELS: Record<string, string> = {
	images: 'Disques de VM',
	rootdir: 'Conteneurs',
	vztmpl: 'Modèles CT',
	iso: 'ISO',
	backup: 'Sauvegardes',
	snippets: 'Snippets',
	import: 'Imports'
};

/** Libellé d'un type de contenu Proxmox ; le nom brut s'il est inconnu. */
export const contentLabel = (content: string) => CONTENT_LABELS[content] ?? content;
