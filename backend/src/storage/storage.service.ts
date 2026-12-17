import { Injectable } from '@nestjs/common';
import type { PhysicalDiskDto, StorageDetailDto } from '@homelab/shared';
import type {
  PveDisk,
  PveNodeStorage,
  PveStorageConfig,
} from '../proxmox/proxmox-api.types.js';
import { ProxmoxClient } from '../proxmox/proxmox.client.js';
import { presentDisks, presentStorageDetails } from './storage.presenter.js';

/** Lecture des disques physiques et des stockages Proxmox du nœud. */
@Injectable()
export class StorageService {
  constructor(private readonly proxmox: ProxmoxClient) {}

  /** Disques physiques du nœud, triés par chemin (`/dev/sda`, `/dev/sdb`…). */
  async getDisks(): Promise<PhysicalDiskDto[]> {
    const disks = await this.proxmox.get<PveDisk[]>(
      this.proxmox.nodePath('/disks/list'),
    );
    return presentDisks(disks);
  }

  /** Stockages du nœud, complétés par leur configuration (chemin, contenu). */
  async getStorages(): Promise<StorageDetailDto[]> {
    const [storages, configs] = await Promise.all([
      this.proxmox.get<PveNodeStorage[]>(this.proxmox.nodePath('/storage')),
      this.proxmox.get<PveStorageConfig[]>('/storage'),
    ]);
    return presentStorageDetails(storages, configs);
  }
}
