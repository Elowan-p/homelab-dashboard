import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Post,
} from '@nestjs/common';
import {
  CONTAINER_ACTIONS,
  type ContainerAction,
  type ContainerActionResultDto,
  type ContainerDetailDto,
  type NodeOverviewDto,
  type TaskStatusDto,
} from '@homelab/shared';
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

@Controller('proxmox')
export class ProxmoxController {
  constructor(private readonly proxmox: ProxmoxService) {}

  @Get('overview')
  getOverview(): Promise<NodeOverviewDto> {
    return this.proxmox.getOverview();
  }

  @Get('containers/:id')
  getContainer(
    @Param('id', ParseIntPipe) id: number,
  ): Promise<ContainerDetailDto> {
    return this.proxmox.getContainer(id);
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

  // L'UPID contient des « : » : le client l'encode (encodeURIComponent), Express le décode
  @Get('tasks/:taskId')
  getTask(@Param('taskId') taskId: string): Promise<TaskStatusDto> {
    return this.proxmox.getTask(taskId);
  }
}
