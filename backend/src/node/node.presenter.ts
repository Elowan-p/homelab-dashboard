import type { NodeOverviewDto } from '@homelab/shared';
import { presentContainer } from '../containers/containers.presenter.js';
import type {
  PveLxc,
  PveNodeStatus,
  PveStorage,
} from '../proxmox/proxmox-api.types.js';
import { toPercent } from '../proxmox/property-string.js';
import { presentStorage } from '../storage/storage.presenter.js';

/**
 * Vue d'ensemble du nœud, conteneurs triés par VMID. Fonction pure, testée
 * dans `node.presenter.spec.ts`.
 *
 * @param node - Nom du nœud.
 * @param status - Charge du nœud.
 * @param lxcs - Conteneurs du nœud.
 * @param storages - Stockages du nœud.
 */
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
