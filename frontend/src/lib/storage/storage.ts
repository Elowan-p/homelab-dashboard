/**
 * Alertes et libellés de la page Stockage.
 *
 * @packageDocumentation
 */
import type { DiskHealth, DiskKind, StorageDetailDto } from '@homelab/shared';

/**
 * État d'un stockage qui ne fonctionne pas normalement :
 * - `disabled` : désactivé volontairement dans Proxmox, sans alerte ;
 * - `unmounted` : point de montage déclaré (`is_mountpoint`) mais rien n'y est
 *   monté. Les conteneurs qui partagent ce dossier y voient un dossier vide ;
 * - `unreachable` : inactif pour une autre raison (partage réseau injoignable…).
 */
export type StorageProblem = 'disabled' | 'unmounted' | 'unreachable';

/** Problème d'un stockage, `null` s'il fonctionne. */
export function storageProblem(storage: StorageDetailDto): StorageProblem | null {
	if (!storage.enabled) return 'disabled';
	if (!storage.active) return storage.isMountpoint ? 'unmounted' : 'unreachable';
	return null;
}

/** Libellé court de chaque problème, pour les badges. */
export const STORAGE_PROBLEM_LABELS: Record<StorageProblem, string> = {
	disabled: 'Désactivé',
	unmounted: 'Démonté',
	unreachable: 'Inaccessible'
};

/** Stockage activé mais inutilisable, signalé par le bandeau d'alerte. */
export interface StorageAlert extends Pick<StorageDetailDto, 'name' | 'path' | 'remountable'> {
	problem: Exclude<StorageProblem, 'disabled'>;
}

/**
 * Stockages activés mais inutilisables (disque démonté, partage injoignable),
 * signalés par un bandeau en haut des pages.
 */
export function storageAlerts(storages: StorageDetailDto[]): StorageAlert[] {
	return storages.flatMap((storage) => {
		const problem = storageProblem(storage);
		if (problem === null || problem === 'disabled') return [];
		const { name, path, remountable } = storage;
		return [{ name, path, remountable, problem }];
	});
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
