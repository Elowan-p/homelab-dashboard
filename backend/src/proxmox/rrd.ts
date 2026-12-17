/**
 * Historiques RRD de Proxmox (`…/rrddata`), communs au nœud et aux conteneurs.
 *
 * @packageDocumentation
 */
import type { MetricPointDto, MetricsTimeframe } from '@homelab/shared';
import type { PveLxcRrdPoint, PveNodeRrdPoint } from './proxmox-api.types.js';
import { toPercent } from './property-string.js';

/** Paramètres d'une requête `rrddata` : moyenne sur la période demandée. */
export const rrdQuery = (timeframe: MetricsTimeframe): string =>
  new URLSearchParams({ timeframe, cf: 'AVERAGE' }).toString();

/** Point RRD normalisé, commun aux nœuds et aux conteneurs (noms de champs différents). */
interface RrdSample {
  time: number;
  cpu?: number;
  memUsed?: number;
  memTotal?: number;
  netIn?: number;
  netOut?: number;
}

/** Type guard : la mesure existe et est un nombre fini (Proxmox omet les points sans données). */
const isMeasured = (value: number | undefined): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Point d'historique, ou `null` s'il manque une mesure (conteneur arrêté à ce moment-là). */
function presentMetricPoint(sample: RrdSample): MetricPointDto | null {
  const { cpu, memUsed, memTotal, netIn, netOut } = sample;
  if (
    !isMeasured(cpu) ||
    !isMeasured(memUsed) ||
    !isMeasured(memTotal) ||
    !isMeasured(netIn) ||
    !isMeasured(netOut)
  ) {
    return null;
  }
  return {
    time: sample.time * 1000,
    cpuPercent: toPercent(cpu),
    memory: {
      usedBytes: Math.round(memUsed),
      totalBytes: Math.round(memTotal),
    },
    netInBytesPerSecond: Math.round(netIn),
    netOutBytesPerSecond: Math.round(netOut),
  };
}

/** Points d'historique complets, dans l'ordre chronologique. */
const presentMetrics = (samples: RrdSample[]): MetricPointDto[] =>
  samples
    .map(presentMetricPoint)
    .filter((point): point is MetricPointDto => point !== null);

/** Historique d'un conteneur (`mem` / `maxmem`). */
export function presentContainerMetrics(
  points: PveLxcRrdPoint[],
): MetricPointDto[] {
  return presentMetrics(
    points.map((p) => ({
      time: p.time,
      cpu: p.cpu,
      memUsed: p.mem,
      memTotal: p.maxmem,
      netIn: p.netin,
      netOut: p.netout,
    })),
  );
}

/** Historique du nœud (`memused` / `memtotal`). */
export function presentNodeMetrics(
  points: PveNodeRrdPoint[],
): MetricPointDto[] {
  return presentMetrics(
    points.map((p) => ({
      time: p.time,
      cpu: p.cpu,
      memUsed: p.memused,
      memTotal: p.memtotal,
      netIn: p.netin,
      netOut: p.netout,
    })),
  );
}
