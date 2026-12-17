import { Injectable } from '@nestjs/common';
import type {
  MetricPointDto,
  MetricsTimeframe,
  NodeOverviewDto,
} from '@homelab/shared';
import type {
  PveLxc,
  PveNodeRrdPoint,
  PveNodeStatus,
  PveStorage,
} from '../proxmox/proxmox-api.types.js';
import { ProxmoxClient } from '../proxmox/proxmox.client.js';
import { presentNodeMetrics, rrdQuery } from '../proxmox/rrd.js';
import { presentNodeOverview } from './node.presenter.js';

@Injectable()
export class NodeService {
  constructor(private readonly proxmox: ProxmoxClient) {}

  /**
   * État du nœud, de ses conteneurs et de ses stockages, en trois appels parallèles.
   *
   * @throws `ServiceUnavailableException` (503) si Proxmox est injoignable.
   */
  async getOverview(): Promise<NodeOverviewDto> {
    const [status, lxcs, storages] = await Promise.all([
      this.proxmox.get<PveNodeStatus>(this.proxmox.nodePath('/status')),
      this.proxmox.get<PveLxc[]>(this.proxmox.nodePath('/lxc')),
      this.proxmox.get<PveStorage[]>(this.proxmox.nodePath('/storage')),
    ]);
    return presentNodeOverview(this.proxmox.node, status, lxcs, storages);
  }

  /**
   * Historique CPU, mémoire et réseau du nœud.
   *
   * @param timeframe - Période couverte : dernière heure, journée ou semaine.
   */
  async getMetrics(timeframe: MetricsTimeframe): Promise<MetricPointDto[]> {
    const points = await this.proxmox.get<PveNodeRrdPoint[]>(
      this.proxmox.nodePath(`/rrddata?${rrdQuery(timeframe)}`),
    );
    return presentNodeMetrics(points);
  }
}
