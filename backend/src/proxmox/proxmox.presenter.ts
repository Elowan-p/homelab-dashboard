import type {
  ContainerSummaryDto,
  NodeOverviewDto,
  StorageSummaryDto,
} from '@homelab/shared';
import type { PveLxc, PveNodeStatus, PveStorage } from './proxmox.types.js';

const toPercent = (fraction = 0) => Math.round(fraction * 1000) / 10;

export function presentContainer(lxc: PveLxc): ContainerSummaryDto {
  return {
    id: Number(lxc.vmid),
    name: lxc.name ?? `CT ${lxc.vmid}`,
    running: lxc.status === 'running',
    cpuPercent: toPercent(lxc.cpu),
    memory: { usedBytes: lxc.mem ?? 0, totalBytes: lxc.maxmem ?? 0 },
    uptimeSeconds: lxc.uptime ?? 0,
  };
}

export function presentStorage(s: PveStorage): StorageSummaryDto {
  return {
    name: s.storage,
    type: s.type,
    active: s.active === 1,
    usage:
      s.used !== undefined && s.total !== undefined
        ? { usedBytes: s.used, totalBytes: s.total }
        : null,
  };
}

export function presentNodeOverview(
  node: string,
  status: PveNodeStatus,
  lxcs: PveLxc[],
  storages: PveStorage[],
): NodeOverviewDto {
  return {
    name: node,
    cpuPercent: toPercent(status.cpu),
    memory: { usedBytes: status.memory.used, totalBytes: status.memory.total },
    uptimeSeconds: status.uptime,
    containers: lxcs.map(presentContainer).sort((a, b) => a.id - b.id),
    storages: storages.map(presentStorage),
  };
}
