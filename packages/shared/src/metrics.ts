import type { UsageBytesDto } from './proxmox.ts';

export const METRICS_TIMEFRAMES = ['hour', 'day', 'week'] as const;

export type MetricsTimeframe = (typeof METRICS_TIMEFRAMES)[number];

export function isMetricsTimeframe(value: unknown): value is MetricsTimeframe {
  return (METRICS_TIMEFRAMES as readonly unknown[]).includes(value);
}

export interface MetricPointDto {
  time: number;
  cpuPercent: number;
  memory: UsageBytesDto;
  netInBytesPerSecond: number;
  netOutBytesPerSecond: number;
}

export type SparklinePointDto = Pick<MetricPointDto, 'time' | 'cpuPercent'>;
