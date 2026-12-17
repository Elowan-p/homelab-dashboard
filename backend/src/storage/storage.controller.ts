import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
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

  /**
   * `POST /api/proxmox/storages/:name/remount` : remonte sur l'hôte le point
   * de montage d'un stockage démonté, et répond 204 une fois que Proxmox le
   * voit de nouveau actif.
   *
   * @param name - Nom du stockage Proxmox.
   */
  @Post('storages/:name/remount')
  @HttpCode(HttpStatus.NO_CONTENT)
  remount(@Param('name') name: string): Promise<void> {
    return this.storage.remount(name);
  }
}
