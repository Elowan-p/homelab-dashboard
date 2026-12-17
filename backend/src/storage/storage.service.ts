import {
  BadGatewayException,
  ConflictException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { PhysicalDiskDto, StorageDetailDto } from '@homelab/shared';
import type {
  PveDisk,
  PveNodeStorage,
  PveStorageConfig,
} from '../proxmox/proxmox-api.types.js';
import { ProxmoxClient } from '../proxmox/proxmox.client.js';
import { HostMountRunner } from './host-mount.runner.js';
import {
  presentDisks,
  presentMountTarget,
  presentStorageDetails,
} from './storage.presenter.js';

/** Lecture des disques physiques et des stockages Proxmox du nœud. */
@Injectable()
export class StorageService {
  constructor(
    private readonly proxmox: ProxmoxClient,
    private readonly hostMount: HostMountRunner,
  ) {}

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
      this.readNodeStorages(),
      this.proxmox.get<PveStorageConfig[]>('/storage'),
    ]);
    return presentStorageDetails(storages, configs, this.hostMount.enabled);
  }

  /**
   * Remonte le point de montage d'un stockage démonté, puis vérifie que
   * Proxmox le voit de nouveau actif. Sans effet s'il est déjà monté.
   *
   * Le chemin monté vient de la configuration Proxmox, jamais de la requête.
   *
   * @param name - Nom du stockage Proxmox.
   * @throws `ServiceUnavailableException` (503) si le remontage n'est pas configuré.
   * @throws `NotFoundException` (404) si le stockage n'existe pas sur le nœud.
   * @throws `ConflictException` (409) s'il est désactivé ou n'est pas un point de montage.
   * @throws `BadGatewayException` (502) si le montage échoue ou ne suffit pas.
   */
  async remount(name: string): Promise<void> {
    if (!this.hostMount.enabled) {
      throw new ServiceUnavailableException(
        'Remontage non configuré : renseignez REMOUNT_SSH_TARGET et REMOUNT_SSH_KEY',
      );
    }

    const [storages, configs] = await Promise.all([
      this.readNodeStorages(),
      this.proxmox.get<PveStorageConfig[]>('/storage'),
    ]);
    const storage = storages.find((s) => s.storage === name);
    if (!storage) {
      throw new NotFoundException(
        `Le stockage ${name} n'existe pas sur ce nœud`,
      );
    }
    if (storage.enabled === 0) {
      throw new ConflictException(`Le stockage ${name} est désactivé`);
    }
    const target = presentMountTarget(configs.find((c) => c.storage === name));
    if (target === null) {
      throw new ConflictException(
        `Le stockage ${name} n'est pas déclaré comme point de montage (is_mountpoint)`,
      );
    }
    if (storage.active === 1) return;

    await this.hostMount.mount(target);

    const after = await this.readNodeStorages();
    if (after.find((s) => s.storage === name)?.active !== 1) {
      throw new BadGatewayException(
        `${target} est monté, mais Proxmox voit toujours ${name} inactif`,
      );
    }
  }

  private readNodeStorages(): Promise<PveNodeStorage[]> {
    return this.proxmox.get<PveNodeStorage[]>(
      this.proxmox.nodePath('/storage'),
    );
  }
}
