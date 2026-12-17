import { describe, expect, it } from 'vitest';
import type { StorageDetailDto } from '@homelab/shared';
import { contentLabel, storageAlerts, storageProblem } from './storage.js';

const storage = (overrides: Partial<StorageDetailDto>): StorageDetailDto => ({
	name: 'local',
	type: 'dir',
	active: true,
	usage: null,
	enabled: true,
	path: '/var/lib/vz',
	isMountpoint: false,
	remountable: false,
	content: [],
	...overrides
});

describe('storageProblem', () => {
	it('distingue un point de montage démonté d’un stockage injoignable', () => {
		expect(storageProblem(storage({}))).toBeNull();
		expect(storageProblem(storage({ isMountpoint: true, active: false }))).toBe('unmounted');
		expect(storageProblem(storage({ type: 'nfs', active: false }))).toBe('unreachable');
	});

	it('considère un stockage désactivé comme désactivé, même inactif', () => {
		expect(storageProblem(storage({ enabled: false, active: false, isMountpoint: true }))).toBe(
			'disabled'
		);
	});
});

describe('storageAlerts', () => {
	it('signale un stockage activé mais démonté, avec son chemin', () => {
		expect(
			storageAlerts([
				storage({}),
				storage({
					name: 'STOREX',
					path: '/mnt/storex',
					isMountpoint: true,
					active: false,
					remountable: true
				})
			])
		).toEqual([{ name: 'STOREX', path: '/mnt/storex', remountable: true, problem: 'unmounted' }]);
	});

	it('ne dit pas « démonté » pour un partage réseau injoignable', () => {
		expect(
			storageAlerts([storage({ name: 'nas', type: 'nfs', path: '/mnt/pve/nas', active: false })])
		).toEqual([{ name: 'nas', path: '/mnt/pve/nas', remountable: false, problem: 'unreachable' }]);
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
