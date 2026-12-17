import {
  BadRequestException,
  Body,
  Controller,
  DefaultValuePipe,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  CONTAINER_ACTIONS,
  METRICS_TIMEFRAMES,
  type ContainerAction,
  type ContainerActionResultDto,
  type ContainerDetailDto,
  type MetricPointDto,
  type MetricsTimeframe,
  type NodeOverviewDto,
  type PhysicalDiskDto,
  type StorageDetailDto,
  type TaskStatusDto,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import { updateContainerConfigSchema } from './container-config.schema.js';
import { ProxmoxService } from './proxmox.service.js';

// ParseEnumPipe attend un objet { clé: valeur } : on le construit depuis la liste partagée
const CONTAINER_ACTION_ENUM = Object.fromEntries(
  CONTAINER_ACTIONS.map((action) => [action, action]),
);

const parseAction = new ParseEnumPipe(CONTAINER_ACTION_ENUM, {
  exceptionFactory: () =>
    new BadRequestException(
      `Action inconnue : attendu ${CONTAINER_ACTIONS.join(', ')}`,
    ),
});

const parseTimeframe = new ParseEnumPipe(
  Object.fromEntries(METRICS_TIMEFRAMES.map((t) => [t, t])),
  {
    exceptionFactory: () =>
      new BadRequestException(
        `Période inconnue : attendu ${METRICS_TIMEFRAMES.join(', ')}`,
      ),
  },
);

// Sans ?timeframe, l'historique de la dernière heure
const defaultTimeframe = new DefaultValuePipe<MetricsTimeframe>('hour');

@Controller('proxmox')
export class ProxmoxController {
  constructor(private readonly proxmox: ProxmoxService) {}

  @Get('overview')
  getOverview(): Promise<NodeOverviewDto> {
    return this.proxmox.getOverview();
  }

  @Get('disks')
  getDisks(): Promise<PhysicalDiskDto[]> {
    return this.proxmox.getDisks();
  }

  @Get('storages')
  getStorages(): Promise<StorageDetailDto[]> {
    return this.proxmox.getStorages();
  }

  @Get('containers/:id')
  getContainer(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ContainerDetailDto> {
    return this.proxmox.getContainer(id);
  }

  @Get('containers/:id/metrics')
  getContainerMetrics(
    @Param('id', ParseIntPipe) id: number,
    @Query('timeframe', defaultTimeframe, parseTimeframe)
    timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    return this.proxmox.getContainerMetrics(id, timeframe);
  }

  @Get('node/metrics')
  getNodeMetrics(
    @Query('timeframe', defaultTimeframe, parseTimeframe)
    timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    return this.proxmox.getNodeMetrics(timeframe);
  }

  // 202 : Proxmox a accepté l'action, son résultat se suit avec GET /tasks/:taskId
  @Post('containers/:id/actions')
  @HttpCode(HttpStatus.ACCEPTED)
  runAction(
    @Param('id', ParseIntPipe) id: number,
    @Body('action', parseAction) action: ContainerAction,
  ): Promise<ContainerActionResultDto> {
    return this.proxmox.runAction(id, action);
  }

  // 204 : Proxmox applique la config sans tâche de fond ; le client relit la fiche pour voir le résultat
  @Put('containers/:id/config')
  @HttpCode(HttpStatus.NO_CONTENT)
  updateConfig(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: updateContainerConfigSchema })
    update: UpdateContainerConfigDto,
  ): Promise<void> {
    return this.proxmox.updateConfig(id, update);
  }

  // L'UPID contient des « : » : le client l'encode (encodeURIComponent), Express le décode
  @Get('tasks/:taskId')
  getTask(@Param('taskId') taskId: string): Promise<TaskStatusDto> {
    return this.proxmox.getTask(taskId);
  }
}
