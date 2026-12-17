import { Module } from '@nestjs/common';
import { ProxmoxModule } from '../proxmox/proxmox.module.js';
import { NodeController } from './node.controller.js';
import { NodeService } from './node.service.js';

@Module({
  imports: [ProxmoxModule],
  controllers: [NodeController],
  providers: [NodeService],
})
export class NodeModule {}
