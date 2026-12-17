/**
 * Mise en forme des valeurs affichées, à la française (`1,5 Go`, `42,3 %`).
 *
 * @packageDocumentation
 */
import type { UsageBytesDto } from '@homelab/shared';

/** Unités binaires (puissances de 1024), en notation française. */
const UNITS = ['o', 'Ko', 'Mo', 'Go', 'To', 'Po'];
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 });

/**
 * Formate une taille en octets avec l'unité adaptée.
 *
 * @example
 * ```ts
 * formatBytes(1536); // '1,5 Ko'
 * ```
 */
export function formatBytes(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0\u00a0o';
	const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
	return `${decimal.format(bytes / 1024 ** exp)}\u00a0${UNITS[exp]}`;
}

/**
 * @param value - Pourcentage de 0 à 100.
 * @returns Par exemple `42,3 %`.
 */
export function formatPercent(value: number): string {
	return percent.format(value / 100);
}

/** Durée de fonctionnement lisible : `3 j 4 h`, `2 h 15 min`… */
export function formatUptime(seconds: number): string {
	if (seconds < 60) return 'moins d’une minute';
	const days = Math.floor(seconds / 86_400);
	const hours = Math.floor((seconds % 86_400) / 3_600);
	const minutes = Math.floor((seconds % 3_600) / 60);
	if (days > 0) return `${days}\u00a0j ${hours}\u00a0h`;
	if (hours > 0) return `${hours}\u00a0h ${minutes}\u00a0min`;
	return `${minutes}\u00a0min`;
}

/**
 * Taux d'occupation borné entre 0 et 1, pour les barres de progression.
 *
 * @returns 0 si le total est inconnu (0).
 */
export function usageRatio({ usedBytes, totalBytes }: UsageBytesDto): number {
	if (totalBytes <= 0) return 0;
	return Math.min(Math.max(usedBytes / totalBytes, 0), 1);
}

/** Niveau d'alerte d'une occupation, qui donne la couleur de la barre. */
export type UsageLevel = 'ok' | 'warn' | 'critical';

/** `critical` à partir de 90 %, `warn` à partir de 75 %, sinon `ok`. */
export function usageLevel(ratio: number): UsageLevel {
	if (ratio >= 0.9) return 'critical';
	if (ratio >= 0.75) return 'warn';
	return 'ok';
}

/** Débit réseau : `1,2 Mo/s`. */
export function formatRate(bytesPerSecond: number): string {
	return `${formatBytes(bytesPerSecond)}/s`;
}
