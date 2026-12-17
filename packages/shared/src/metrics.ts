import type { UsageBytesDto } from './common.ts';
import { isOneOf } from './guards.ts';

/** Périodes d'historique proposées par Proxmox (`timeframe` de l'API RRD). */
export const METRICS_TIMEFRAMES = ['hour', 'day', 'week'] as const;

/** Période d'historique des métriques. */
export type MetricsTimeframe = (typeof METRICS_TIMEFRAMES)[number];

/**
 * Vérifie qu'une valeur reçue (paramètre d'URL) est une période connue.
 *
 * @param value - Valeur à tester.
 * @returns `true` si `value` est l'une des {@link METRICS_TIMEFRAMES}.
 */
export function isMetricsTimeframe(value: unknown): value is MetricsTimeframe {
  return isOneOf(METRICS_TIMEFRAMES, value);
}

/**
 * Un point d'historique (moyenne sur l'intervalle) d'un nœud ou d'un conteneur,
 * renvoyé par les routes `…/metrics?timeframe=hour|day|week`.
 */
export interface MetricPointDto {
  /** Horodatage en millisecondes depuis l'epoch. */
  time: number;
  /** Charge CPU, de 0 à 100. */
  cpuPercent: number;
  memory: UsageBytesDto;
  netInBytesPerSecond: number;
  netOutBytesPerSecond: number;
}
