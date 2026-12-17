import { Controller, Get, Query } from '@nestjs/common';
import type {
  MetricPointDto,
  MetricsTimeframe,
  NodeOverviewDto,
} from '@homelab/shared';
import { TIMEFRAME_PIPES } from '../common/timeframe.pipe.js';
import { NodeService } from './node.service.js';

@Controller('proxmox')
export class NodeController {
  constructor(private readonly node: NodeService) {}
  @Get('overview')
  getOverview(): Promise<NodeOverviewDto> {
    return this.node.getOverview();
  }

  /**
   * `GET /api/proxmox/node/metrics?timeframe=hour|day|week` : historique du nœud.
   *
   * @param timeframe - Période couverte (dernière heure par défaut).
   */
  @Get('node/metrics')
  getMetrics(
    @Query('timeframe', ...TIMEFRAME_PIPES) timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    return this.node.getMetrics(timeframe);
  }
}
