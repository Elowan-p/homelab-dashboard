import type { MetricPointDto, MetricsTimeframe, SparklinePointDto } from '#lib/types.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export interface Period {
	timeframe: MetricsTimeframe;
	/** Valeur du paramètre d'URL, en français comme les routes (?periode=jour) */
	param: string;
	label: string;
	/** Fin de phrase : « CPU sur la dernière heure » */
	summary: string;
	durationMs: number;
}

export const PERIOD_PARAM = 'periode';

export const PERIODS: readonly Period[] = [
	{
		timeframe: 'hour',
		param: 'heure',
		label: 'Heure',
		summary: 'la dernière heure',
		durationMs: HOUR
	},
	{
		timeframe: 'day',
		param: 'jour',
		label: 'Jour',
		summary: 'les dernières 24 h',
		durationMs: DAY
	},
	{
		timeframe: 'week',
		param: 'semaine',
		label: 'Semaine',
		summary: 'les 7 derniers jours',
		durationMs: 7 * DAY
	}
];

// Paramètre absent ou inconnu : la dernière heure plutôt qu'une erreur, un lien mal tapé reste une page utile
export function periodFromParam(param: string | null): Period {
	return PERIODS.find((p) => p.param === param) ?? PERIODS[0];
}

// La vue d'ensemble n'envoie au navigateur que ce que la miniature trace
export function toSparkline(points: MetricPointDto[]): SparklinePointDto[] {
	return points.map(({ time, cpuPercent }) => ({ time, cpuPercent }));
}

const NICE_STEPS = [1, 2, 2.5, 5, 10];

// Haut d'axe lisible : arrondi vers le haut à 1, 2, 2,5 ou 5 × 10ⁿ
export function niceCeiling(value: number): number {
	if (!Number.isFinite(value) || value <= 0) return 1;
	const magnitude = 10 ** Math.floor(Math.log10(value));
	const step = NICE_STEPS.find((s) => s * magnitude >= value * (1 - 1e-9)) ?? 10;
	return step * magnitude;
}

// Même chose en unités binaires, pour que formatBytes affiche un nombre rond (« 2 Mo » plutôt que « 1,9 Mo »)
export function niceBytesCeiling(bytes: number): number {
	if (!Number.isFinite(bytes) || bytes <= 0) return 1024;
	const unit = 1024 ** Math.max(0, Math.floor(Math.log(bytes) / Math.log(1024)));
	return niceCeiling(bytes / unit) * unit;
}

/**
 * Découpe une série en tronçons continus, sous forme d'intervalles d'indices [début, fin].
 * Le backend retire les points sans mesure (conteneur arrêté) : un écart de plus d'1,5 fois le pas habituel
 * est une coupure, qu'on laisse visible au lieu de relier les deux bords par une droite trompeuse.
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

export interface PlotDomain {
	start: number;
	end: number;
	yMax: number;
}

export interface PlotPaths {
	line: string;
	area: string;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Tracés SVG dans un repère de 100 × 100 (x de gauche à droite, y de haut en bas),
 * étiré à la taille du graphique par preserveAspectRatio="none".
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
		// Un point isolé : un segment de longueur nulle, que le bout arrondi du trait rend comme un point
		line.push(`M${coords.join(' L')}${from === to ? ' l0 0' : ''}`);
		area.push(`M${x(times[from])} 100 L${coords.join(' L')} L${x(times[to])} 100 Z`);
	}
	return { line: line.join(' '), area: area.join(' ') };
}

// Pas entre deux graduations de l'axe du temps, choisi pour 3 à 4 libellés
const TICK_STEP: Record<MetricsTimeframe, number> = {
	hour: 15 * MINUTE,
	day: 6 * HOUR,
	week: 2 * DAY
};

// Graduations calées sur l'heure locale (12:15, 18:00, minuit…), strictement entre start et end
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

export function formatTickTime(time: number, timeframe: MetricsTimeframe): string {
	return (timeframe === 'week' ? dayFormat : clockFormat).format(time);
}

// Heure d'un point dans l'infobulle et le tableau : le jour n'est utile qu'au-delà d'une heure
export function formatPointTime(time: number, timeframe: MetricsTimeframe): string {
	return (timeframe === 'hour' ? clockFormat : fullFormat).format(time);
}
