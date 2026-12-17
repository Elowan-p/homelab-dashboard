/**
 * Historique des mesures : période choisie dans l'URL (`?periode=jour`) et
 * réduction des points pour les mini-graphiques.
 *
 * @packageDocumentation
 */
import type { MetricPointDto, MetricsTimeframe } from '@homelab/shared';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Période d'historique proposée dans l'interface. */
export interface Period {
	timeframe: MetricsTimeframe;
	param: string;
	label: string;
	summary: string;
	durationMs: number;
}

/** Nom du paramètre d'URL qui porte la période (`?periode=jour`). */
export const PERIOD_PARAM = 'periode';

/** Périodes proposées ; la première est la période par défaut. */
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

/**
 * Retrouve la période à partir du paramètre d'URL.
 *
 * @param param - Valeur de `?periode=`, `null` si absente.
 * @returns La période correspondante, ou la dernière heure par défaut.
 */
export function periodFromParam(param: string | null): Period {
	return PERIODS.find((p) => p.param === param) ?? PERIODS[0];
}

/** Point réduit au CPU, pour les mini-graphiques de la page d'accueil. */
export type SparklinePoint = Pick<MetricPointDto, 'time' | 'cpuPercent'>;

/** Réduit les points au CPU, pour les mini-graphiques de la page d'accueil. */
export function toSparkline(points: MetricPointDto[]): SparklinePoint[] {
	return points.map(({ time, cpuPercent }) => ({ time, cpuPercent }));
}
