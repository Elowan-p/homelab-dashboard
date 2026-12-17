import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  CONTAINER_ACTIONS,
  type ContainerAction,
  type ContainerActionResultDto,
  type ContainerDetailDto,
  type MetricPointDto,
  type MetricsTimeframe,
  type UpdateContainerConfigDto,
} from '@homelab/shared';
import { oneOfPipe } from '../common/one-of.pipe.js';
import { TIMEFRAME_PIPES } from '../common/timeframe.pipe.js';
import { updateContainerConfigSchema } from './container-config.schema.js';
import { ContainersService } from './containers.service.js';

const parseAction = oneOfPipe(CONTAINER_ACTIONS, 'Action');

/**
 * Routes des conteneurs, sous `/api/proxmox/containers`. Toutes exigent un JWT.
 * Un `:id` non numérique est refusé (400) avant d'appeler Proxmox.
 */
@Controller('proxmox/containers')
export class ContainersController {
  constructor(private readonly containers: ContainersService) {}

  /**
   * `GET /api/proxmox/containers/:id` : détail d'un conteneur.
   *
   * @param id - VMID du conteneur.
   */
  @Get(':id')
  getContainer(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ContainerDetailDto> {
    return this.containers.getContainer(id);
  }

  /**
   * `GET /api/proxmox/containers/:id/metrics?timeframe=hour|day|week` :
   * historique d'un conteneur (dernière heure par défaut).
   *
   * @param id - VMID du conteneur.
   * @param timeframe - Période couverte.
   */
  @Get(':id/metrics')
  getMetrics(
    @Param('id', ParseIntPipe) id: number,
    @Query('timeframe', ...TIMEFRAME_PIPES) timeframe: MetricsTimeframe,
  ): Promise<MetricPointDto[]> {
    return this.containers.getMetrics(id, timeframe);
  }

  /**
   * `POST /api/proxmox/containers/:id/actions` avec `{ "action": "start" }` :
   * lance l'action et répond 202 avec l'identifiant de la tâche à suivre.
   *
   * @param id - VMID du conteneur.
   * @param action - `start`, `shutdown`, `stop` ou `reboot`.
   */
  @Post(':id/actions')
  @HttpCode(HttpStatus.ACCEPTED)
  runAction(
    @Param('id', ParseIntPipe) id: number,
    @Body('action', parseAction) action: ContainerAction,
  ): Promise<ContainerActionResultDto> {
    return this.containers.runAction(id, action);
  }

  /**
   * `PUT /api/proxmox/containers/:id/config` : modifie la configuration et
   * répond 204. Le corps est validé par `updateContainerConfigSchema`.
   *
   * @param id - VMID du conteneur.
   * @param update - Champs à modifier.
   */
  @Put(':id/config')
  @HttpCode(HttpStatus.NO_CONTENT)
  updateConfig(
    @Param('id', ParseIntPipe) id: number,
    @Body({ schema: updateContainerConfigSchema })
    update: UpdateContainerConfigDto,
  ): Promise<void> {
    return this.containers.updateConfig(id, update);
  }
}
