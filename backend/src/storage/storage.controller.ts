import { Controller, Get } from '@nestjs/common';
import type { PhysicalDiskDto, StorageDetailDto } from '@homelab/shared';
import { StorageService } from './storage.service.js';

/** Routes du stockage, sous `/api/proxmox`. Toutes exigent un JWT. */
@Controller('proxmox')
export class StorageController {
  constructor(private readonly storage: StorageService) {}

  /** `GET /api/proxmox/disks` : disques physiques du nœud et leur état SMART. */
  @Get('disks')
  getDisks(): Promise<PhysicalDiskDto[]> {
    return this.storage.getDisks();
  }

  /** `GET /api/proxmox/storages` : stockages du nœud avec leur configuration. */
  @Get('storages')
  getStorages(): Promise<StorageDetailDto[]> {
    return this.storage.getStorages();
  }
}
