import { describe, expect, it } from 'vitest';
import { periodFromParam, toSparkline } from './history.js';

describe('periodFromParam', () => {
	it('lit la période française de l’URL', () => {
		expect(periodFromParam('semaine').timeframe).toBe('week');
		expect(periodFromParam('jour').timeframe).toBe('day');
	});

	it('retombe sur la dernière heure sans paramètre ou avec une valeur inconnue', () => {
		expect(periodFromParam(null).timeframe).toBe('hour');
		expect(periodFromParam('week').timeframe).toBe('hour');
	});
});

describe('toSparkline', () => {
	it('ne garde que l’heure et le CPU', () => {
		expect(
			toSparkline([
				{
					time: 1,
					cpuPercent: 4.4,
					memory: { usedBytes: 1, totalBytes: 2 },
					netInBytesPerSecond: 3,
					netOutBytesPerSecond: 4
				}
			])
		).toEqual([{ time: 1, cpuPercent: 4.4 }]);
	});
});
