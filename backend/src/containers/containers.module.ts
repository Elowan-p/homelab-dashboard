import { Module } from '@nestjs/common';
import { ProxmoxModule } from '../proxmox/proxmox.module.js';
import { ContainersController } from './containers.controller.js';
import { ContainersService } from './containers.service.js';

/** Conteneurs LXC : détail, historique, actions et modification de la configuration. */
@Module({
  imports: [ProxmoxModule],
  controllers: [ContainersController],
  providers: [ContainersService],
})
export class ContainersModule {}
