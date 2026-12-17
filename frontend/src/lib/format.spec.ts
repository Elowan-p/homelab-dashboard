import { describe, expect, it } from 'vitest';
import {
	formatBytes,
	formatPercent,
	formatRate,
	formatUptime,
	usageLevel,
	usageRatio
} from './format.js';

// Intl insère des espaces insécables (U+00A0, U+202F) : on les normalise pour des assertions lisibles
const plain = (s: string) => s.replace(/\s/g, ' ');

describe('formatBytes', () => {
	it('choisit l’unité binaire adaptée', () => {
		expect(plain(formatBytes(512))).toBe('512 o');
		expect(plain(formatBytes(1536))).toBe('1,5 Ko');
		expect(plain(formatBytes(16 * 1024 ** 3))).toBe('16 Go');
	});

	it('renvoie 0 o pour une valeur nulle, négative ou invalide', () => {
		expect(plain(formatBytes(0))).toBe('0 o');
		expect(plain(formatBytes(-1))).toBe('0 o');
		expect(plain(formatBytes(Number.NaN))).toBe('0 o');
	});
});

describe('formatPercent', () => {
	it('formate un pourcentage déjà multiplié par 100', () => {
		expect(plain(formatPercent(12.5))).toBe('12,5 %');
	});
});

describe('formatUptime', () => {
	it('affiche jours et heures, ou heures et minutes', () => {
		expect(plain(formatUptime(3 * 86_400 + 4 * 3_600 + 59))).toBe('3 j 4 h');
		expect(plain(formatUptime(2 * 3_600 + 5 * 60))).toBe('2 h 5 min');
		expect(plain(formatUptime(42 * 60))).toBe('42 min');
		expect(formatUptime(30)).toBe('moins d’une minute');
	});
});

describe('usageRatio', () => {
	it('borne le ratio entre 0 et 1 et gère un total nul', () => {
		expect(usageRatio({ usedBytes: 4, totalBytes: 16 })).toBe(0.25);
		expect(usageRatio({ usedBytes: 20, totalBytes: 16 })).toBe(1);
		expect(usageRatio({ usedBytes: 4, totalBytes: 0 })).toBe(0);
	});
});

describe('usageLevel', () => {
	it('passe en alerte à 75 % et en critique à 90 %', () => {
		expect(usageLevel(0.74)).toBe('ok');
		expect(usageLevel(0.75)).toBe('warn');
		expect(usageLevel(0.9)).toBe('critical');
	});
});

describe('formatRate', () => {
	it('ajoute « /s » à la taille', () => {
		expect(plain(formatRate(1536))).toBe('1,5 Ko/s');
	});
});
