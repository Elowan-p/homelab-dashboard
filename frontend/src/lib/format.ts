import type { UsageBytesDto } from '#lib/types.js';

const UNITS = ['o', 'Ko', 'Mo', 'Go', 'To', 'Po'];
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
const percent = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 1 });

// Taille en unités binaires (1 Go = 1024 Mo), comme Proxmox
export function formatBytes(bytes: number): string {
	if (!Number.isFinite(bytes) || bytes <= 0) return '0\u00a0o';
	const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1);
	return `${decimal.format(bytes / 1024 ** exp)}\u00a0${UNITS[exp]}`;
}

// `value` est déjà un pourcentage (12.5 pour 12,5 %), comme les champs cpuPercent du backend
export function formatPercent(value: number): string {
	return percent.format(value / 100);
}

export function formatUptime(seconds: number): string {
	if (seconds < 60) return 'moins d’une minute';
	const days = Math.floor(seconds / 86_400);
	const hours = Math.floor((seconds % 86_400) / 3_600);
	const minutes = Math.floor((seconds % 3_600) / 60);
	if (days > 0) return `${days}\u00a0j ${hours}\u00a0h`;
	if (hours > 0) return `${hours}\u00a0h ${minutes}\u00a0min`;
	return `${minutes}\u00a0min`;
}

// Part utilisée entre 0 et 1 ; 0 si le total est inconnu
export function usageRatio({ usedBytes, totalBytes }: UsageBytesDto): number {
	if (totalBytes <= 0) return 0;
	return Math.min(Math.max(usedBytes / totalBytes, 0), 1);
}

export type UsageLevel = 'ok' | 'warn' | 'critical';

export function usageLevel(ratio: number): UsageLevel {
	if (ratio >= 0.9) return 'critical';
	if (ratio >= 0.75) return 'warn';
	return 'ok';
}

// Débit réseau, ex. « 1,2 Mo/s »
export function formatRate(bytesPerSecond: number): string {
	return `${formatBytes(bytesPerSecond)}/s`;
}
