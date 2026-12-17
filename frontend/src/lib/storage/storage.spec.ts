import { describe, expect, it } from 'vitest';
import type { StorageDetailDto } from '@homelab/shared';
import { contentLabel, storageAlerts } from './storage.js';

const storage = (overrides: Partial<StorageDetailDto>): StorageDetailDto => ({
	name: 'local',
	type: 'dir',
	active: true,
	usage: null,
	enabled: true,
	path: '/var/lib/vz',
	isMountpoint: false,
	content: [],
	...overrides
});

describe('storageAlerts', () => {
	it('signale un stockage activé mais inactif, avec son chemin', () => {
		expect(
			storageAlerts([
				storage({}),
				storage({ name: 'STOREX', path: '/mnt/storex', isMountpoint: true, active: false })
			])
		).toEqual([{ name: 'STOREX', path: '/mnt/storex' }]);
	});

	it('ignore un stockage désactivé dans la configuration', () => {
		expect(storageAlerts([storage({ name: 'old-nas', enabled: false, active: false })])).toEqual(
			[]
		);
	});
});

describe('contentLabel', () => {
	it('traduit les contenus connus et garde les autres tels quels', () => {
		expect(contentLabel('rootdir')).toBe('Conteneurs');
		expect(contentLabel('nouveau')).toBe('nouveau');
	});
});
