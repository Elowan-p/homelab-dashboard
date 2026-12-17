import type { DiskHealth, DiskKind, StorageAlertDto, StorageDetailDto } from '#lib/types.js';

/**
 * Stockages à signaler : activés dans la configuration mais inactifs sur le nœud,
 * typiquement un disque USB débranché. Un stockage désactivé exprès ne déclenche rien.
 */
export function storageAlerts(storages: StorageDetailDto[]): StorageAlertDto[] {
	return storages.filter((s) => s.enabled && !s.active).map(({ name, path }) => ({ name, path }));
}

export const DISK_KIND_LABELS: Record<DiskKind, string> = {
	ssd: 'SSD',
	hdd: 'HDD',
	usb: 'USB',
	unknown: 'Type inconnu'
};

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

// Un type de contenu inconnu (version future de Proxmox) s'affiche tel quel
export const contentLabel = (content: string) => CONTENT_LABELS[content] ?? content;
