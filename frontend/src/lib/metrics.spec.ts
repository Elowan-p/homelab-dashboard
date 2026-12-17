import { describe, expect, it } from 'vitest';
import {
	continuousRuns,
	niceBytesCeiling,
	niceCeiling,
	periodFromParam,
	plotPaths,
	timeTicks,
	toSparkline
} from './metrics.js';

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

describe('niceCeiling', () => {
	it.each([
		[0.3, 0.5],
		[3.7, 5],
		[12, 20],
		[22, 25],
		[100, 100],
		[0, 1]
	])('arrondit %d à %d', (value, expected) => {
		expect(niceCeiling(value)).toBeCloseTo(expected);
	});
});

describe('niceBytesCeiling', () => {
	it('arrondit dans l’unité binaire de la valeur', () => {
		expect(niceBytesCeiling(1.7 * 1024 ** 2)).toBe(2 * 1024 ** 2);
		expect(niceBytesCeiling(700)).toBe(1000);
	});
});

describe('continuousRuns', () => {
	it('garde une série régulière d’un seul tenant', () => {
		expect(continuousRuns([0, 60, 120, 180])).toEqual([[0, 3]]);
	});

	it('coupe là où des points vides ont été retirés', () => {
		// 180 et 240 manquent : le conteneur était arrêté
		expect(continuousRuns([0, 60, 120, 300, 360])).toEqual([
			[0, 2],
			[3, 4]
		]);
	});

	it('accepte une série vide ou d’un seul point', () => {
		expect(continuousRuns([])).toEqual([]);
		expect(continuousRuns([42])).toEqual([[0, 0]]);
	});
});

describe('plotPaths', () => {
	const domain = { start: 0, end: 100, yMax: 50 };

	it('place les points dans un repère 100 × 100, y vers le bas', () => {
		const { line, area } = plotPaths([0, 50, 100], [0, 25, 50], domain);

		expect(line).toBe('M0 100 L50 50 L100 0');
		expect(area).toBe('M0 100 L0 100 L50 50 L100 0 L100 100 Z');
	});

	it('trace un tronçon par période mesurée et un point visible pour une mesure isolée', () => {
		const { line } = plotPaths([0, 10, 20, 80], [10, 10, 10, 10], domain);

		expect(line).toBe('M0 80 L10 80 L20 80 M80 80 l0 0');
	});

	it('borne les valeurs hors axe au lieu de sortir du cadre', () => {
		expect(plotPaths([0, 100], [-5, 80], domain).line).toBe('M0 100 L100 0');
	});
});

describe('timeTicks', () => {
	const at = (h: number, m = 0) => new Date(2026, 11, 17, h, m).getTime();

	it('gradue la dernière heure tous les quarts d’heure', () => {
		expect(timeTicks(at(9, 7), at(10, 7), 'hour')).toEqual([
			at(9, 15),
			at(9, 30),
			at(9, 45),
			at(10, 0)
		]);
	});

	it('gradue la semaine à minuit, tous les deux jours', () => {
		const start = new Date(2026, 11, 10, 9).getTime();
		const ticks = timeTicks(start, start + 7 * 86_400_000, 'week');

		expect(ticks.map((t) => new Date(t).getDate())).toEqual([11, 13, 15, 17]);
		expect(ticks.every((t) => new Date(t).getHours() === 0)).toBe(true);
	});
});
