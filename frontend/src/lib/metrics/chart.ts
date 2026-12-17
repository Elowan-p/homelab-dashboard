/**
 * Géométrie des graphiques d'historique : échelles, tracés SVG et graduations.
 *
 * @packageDocumentation
 */
import type { MetricsTimeframe } from '@homelab/shared';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Multiplicateurs « ronds » pour le haut de l'axe vertical. */
const NICE_STEPS = [1, 2, 2.5, 5, 10];

/**
 * Arrondit au-dessus à une valeur ronde, pour le maximum de l'axe.
 *
 * @example
 * ```ts
 * niceCeiling(37); // 50
 * ```
 */
export function niceCeiling(value: number): number {
	if (!Number.isFinite(value) || value <= 0) return 1;
	const magnitude = 10 ** Math.floor(Math.log10(value));
	const step = NICE_STEPS.find((s) => s * magnitude >= value * (1 - 1e-9)) ?? 10;
	return step * magnitude;
}

/** Comme {@link niceCeiling}, en restant sur une unité binaire (Ko, Mo, Go…). */
export function niceBytesCeiling(bytes: number): number {
	if (!Number.isFinite(bytes) || bytes <= 0) return 1024;
	const unit = 1024 ** Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024)));
	return niceCeiling(bytes / unit) * unit;
}

/**
 * Découpe une série en segments continus : un écart de plus d'1,5 fois le plus petit
 * écart de la série (conteneur arrêté) coupe la courbe au lieu de relier les points.
 *
 * @param times - Horodatages triés.
 * @returns Les couples `[début, fin]` d'indices de chaque segment.
 */
export function continuousRuns(times: readonly number[]): [number, number][] {
	if (times.length === 0) return [];
	const gaps = times.slice(1).map((t, i) => t - times[i]);
	const step = Math.min(...gaps.filter((g) => g > 0));
	const runs: [number, number][] = [];
	let start = 0;
	gaps.forEach((gap, i) => {
		if (gap > step * 1.5) {
			runs.push([start, i]);
			start = i + 1;
		}
	});
	runs.push([start, times.length - 1]);
	return runs;
}

/** Bornes du graphique : intervalle de temps affiché et maximum vertical. */
export interface PlotDomain {
	start: number;
	end: number;
	yMax: number;
}

/** Attributs `d` des chemins SVG de la courbe et de l'aire sous la courbe. */
export interface PlotPaths {
	line: string;
	area: string;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Calcule les tracés SVG d'une série, dans un repère de 0 à 100 sur chaque axe.
 *
 * @param times - Horodatages des points.
 * @param values - Valeurs, de même longueur que `times`.
 * @param domain - Bornes du graphique.
 */
export function plotPaths(
	times: readonly number[],
	values: readonly number[],
	{ start, end, yMax }: PlotDomain
): PlotPaths {
	const x = (t: number) => round(((t - start) / (end - start || 1)) * 100);
	const y = (v: number) => round(100 - (Math.min(Math.max(v, 0), yMax) / (yMax || 1)) * 100);

	const line: string[] = [];
	const area: string[] = [];
	for (const [from, to] of continuousRuns(times)) {
		const coords = [];
		for (let i = from; i <= to; i++) coords.push(`${x(times[i])} ${y(values[i])}`);
		line.push(`M${coords.join(' L')}${from === to ? ' l0 0' : ''}`);
		area.push(`M${x(times[from])} 100 L${coords.join(' L')} L${x(times[to])} 100 Z`);
	}
	return { line: line.join(' '), area: area.join(' ') };
}

/** Écart entre deux graduations, selon la période. */
const TICK_STEP: Record<MetricsTimeframe, number> = {
	hour: 15 * MINUTE,
	day: 6 * HOUR,
	week: 2 * DAY
};

/**
 * Graduations de l'axe du temps, alignées sur des heures rondes
 * (quarts d'heure, tranches de 6 h, minuits).
 */
export function timeTicks(start: number, end: number, timeframe: MetricsTimeframe): number[] {
	const step = TICK_STEP[timeframe];
	const first = new Date(start);
	if (timeframe === 'hour') {
		first.setMinutes(Math.ceil((first.getMinutes() + 1e-9) / 15) * 15, 0, 0);
	} else if (timeframe === 'day') {
		first.setHours(Math.ceil((first.getHours() + 1e-9) / 6) * 6, 0, 0, 0);
	} else {
		first.setHours(24, 0, 0, 0);
	}
	const ticks: number[] = [];
	for (let t = first.getTime(); t < end; t += step) {
		if (t > start) ticks.push(t);
	}
	return ticks;
}

const clockFormat = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
const dayFormat = new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric' });
const fullFormat = new Intl.DateTimeFormat('fr-FR', {
	weekday: 'short',
	day: 'numeric',
	month: 'short',
	hour: '2-digit',
	minute: '2-digit'
});

/** Libellé d'une graduation : l'heure, ou le jour pour la semaine. */
export function formatTickTime(time: number, timeframe: MetricsTimeframe): string {
	return (timeframe === 'week' ? dayFormat : clockFormat).format(time);
}

/** Libellé de l'infobulle d'un point : l'heure, avec la date au-delà d'une heure. */
export function formatPointTime(time: number, timeframe: MetricsTimeframe): string {
	return (timeframe === 'hour' ? clockFormat : fullFormat).format(time);
}
