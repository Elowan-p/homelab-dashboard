import { Module } from '@nestjs/common';
import { ProxmoxController } from './proxmox.controller.js';
import { ProxmoxService } from './proxmox.service.js';

@Module({
  controllers: [ProxmoxController],
  providers: [ProxmoxService],
  exports: [ProxmoxService],
})
export class ProxmoxModule {}
