import { Controller, Get, Param } from '@nestjs/common';
import type { TaskStatusDto } from '@homelab/shared';
import { TasksService } from './tasks.service.js';

/** Routes des tâches, sous `/api/proxmox/tasks`. Toutes exigent un JWT. */
@Controller('proxmox/tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  /**
   * `GET /api/proxmox/tasks/:taskId` : état d'une tâche lancée par une action.
   *
   * @param taskId - UPID renvoyé au lancement de l'action.
   */
  @Get(':taskId')
  getTask(@Param('taskId') taskId: string): Promise<TaskStatusDto> {
    return this.tasks.getTask(taskId);
  }
}
