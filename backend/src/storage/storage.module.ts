import { Module } from '@nestjs/common';
import { ProxmoxModule } from '../proxmox/proxmox.module.js';
import { HostMountRunner } from './host-mount.runner.js';
import { StorageController } from './storage.controller.js';
import { StorageService } from './storage.service.js';

/**
 * Disques physiques (état SMART, usure) et stockages Proxmox du nœud, avec le
 * remontage par SSH des points de montage démontés.
 */
@Module({
  imports: [ProxmoxModule],
  controllers: [StorageController],
  providers: [StorageService, HostMountRunner],
})
export class StorageModule {}
