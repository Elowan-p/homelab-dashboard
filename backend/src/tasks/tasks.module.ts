import { Module } from '@nestjs/common';
import { ProxmoxModule } from '../proxmox/proxmox.module.js';
import { TasksController } from './tasks.controller.js';
import { TasksService } from './tasks.service.js';

/** Suivi des tâches Proxmox (démarrage, arrêt…) jusqu'à leur fin. */
@Module({
  imports: [ProxmoxModule],
  controllers: [TasksController],
  providers: [TasksService],
})
export class TasksModule {}
