import { Module } from '@nestjs/common';
import { ProxmoxModule } from '../proxmox/proxmox.module.js';
import { StorageController } from './storage.controller.js';
import { StorageService } from './storage.service.js';

/** Disques physiques (état SMART, usure) et stockages Proxmox du nœud. */
@Module({
  imports: [ProxmoxModule],
  controllers: [StorageController],
  providers: [StorageService],
})
export class StorageModule {}
