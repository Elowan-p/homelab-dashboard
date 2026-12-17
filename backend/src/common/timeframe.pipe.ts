import { DefaultValuePipe } from '@nestjs/common';
import { METRICS_TIMEFRAMES, type MetricsTimeframe } from '@homelab/shared';
import { oneOfPipe } from './one-of.pipe.js';

/**
 * Pipes du paramètre `?timeframe=hour|day|week` des routes d'historique :
 * dernière heure par défaut, 400 pour une autre valeur.
 *
 * @example
 * ```ts
 * @Query('timeframe', ...TIMEFRAME_PIPES) timeframe: MetricsTimeframe
 * ```
 */
export const TIMEFRAME_PIPES = [
  new DefaultValuePipe<MetricsTimeframe>('hour'),
  oneOfPipe(METRICS_TIMEFRAMES, 'Période'),
] as const;
