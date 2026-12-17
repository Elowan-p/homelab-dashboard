import { BadRequestException, Injectable } from '@nestjs/common';
import type { TaskStatusDto } from '@homelab/shared';
import type { PveTaskStatus } from '../proxmox/proxmox-api.types.js';
import { ProxmoxClient } from '../proxmox/proxmox.client.js';
import { presentTaskStatus, upidNode } from './tasks.presenter.js';

/** Suivi des tâches Proxmox lancées par les actions sur les conteneurs. */
@Injectable()
export class TasksService {
  constructor(private readonly proxmox: ProxmoxClient) {}

  /**
   * État d'une tâche.
   *
   * @param taskId - UPID de la tâche.
   * @throws `BadRequestException` (400) si l'UPID est malformé ou désigne un
   * autre nœud : on ne laisse pas interroger une tâche quelconque du cluster.
   */
  async getTask(taskId: string): Promise<TaskStatusDto> {
    if (upidNode(taskId) !== this.proxmox.node) {
      throw new BadRequestException(
        `Identifiant de tâche invalide pour le nœud ${this.proxmox.node}`,
      );
    }
    const task = await this.proxmox.get<PveTaskStatus>(
      this.proxmox.nodePath(`/tasks/${encodeURIComponent(taskId)}/status`),
    );
    return presentTaskStatus(task);
  }
}
