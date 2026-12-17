// Exécuté au runtime comme actions.ts : le back valide la période, le front construit son sélecteur.
// TypeScript « effaçable » uniquement (pas d'enum ni de namespace).
import type { UsageBytesDto } from './proxmox.ts';

// Périodes proposées par Proxmox pour son historique (rrddata), du plus fin au plus large
export const METRICS_TIMEFRAMES = ['hour', 'day', 'week'] as const;

export type MetricsTimeframe = (typeof METRICS_TIMEFRAMES)[number];

export function isMetricsTimeframe(value: unknown): value is MetricsTimeframe {
  return (METRICS_TIMEFRAMES as readonly unknown[]).includes(value);
}

// GET /api/proxmox/containers/:id/metrics et /api/proxmox/node/metrics : un point par intervalle mesuré
export interface MetricPointDto {
  // Début de l'intervalle, en millisecondes depuis l'epoch (utilisable tel quel par new Date())
  time: number;
  cpuPercent: number;
  memory: UsageBytesDto;
  // Débits moyens sur l'intervalle
  netInBytesPerSecond: number;
  netOutBytesPerSecond: number;
}

// Courbe miniature de la vue d'ensemble : seul le CPU est envoyé au navigateur
export type SparklinePointDto = Pick<MetricPointDto, 'time' | 'cpuPercent'>;
