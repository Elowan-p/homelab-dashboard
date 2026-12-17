import {
  BadGatewayException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { useMockProxmox } from '../proxmox/proxmox.testing.js';
import type { HostMountRunner } from './host-mount.runner.js';
import { StorageService } from './storage.service.js';

describe('StorageService', () => {
  const mock = useMockProxmox();
  const hostMount = (enabled = false) => ({
    enabled,
    mount: vi.fn<HostMountRunner['mount']>().mockResolvedValue(undefined),
  });
  const service = (runner = hostMount()) =>
    new StorageService(mock.client(), runner as unknown as HostMountRunner);

  it('lit les disques du nœud configuré', async () => {
    mock.replyGet('/nodes/pve/disks/list', [
      { devpath: '/dev/sdb', size: 2, type: 'usb', health: 'UNKNOWN' },
      { devpath: '/dev/sda', size: 1, type: 'ssd', health: 'PASSED' },
    ]);

    const disks = await service().getDisks();

    expect(disks.map((d) => [d.devPath, d.health])).toEqual([
      ['/dev/sda', 'ok'],
      ['/dev/sdb', 'unknown'],
    ]);
  });

  it("croise l'état du nœud avec la configuration des stockages", async () => {
    mock.replyGet('/nodes/pve/storage', [
      { storage: 'STOREX', type: 'dir', active: 0, enabled: 1 },
    ]);
    mock.replyGet('/storage', [
      {
        storage: 'STOREX',
        type: 'dir',
        path: '/mnt/storex',
        is_mountpoint: 'yes',
      },
    ]);

    expect(await service().getStorages()).toEqual([
      expect.objectContaining({
        name: 'STOREX',
        active: false,
        path: '/mnt/storex',
        isMountpoint: true,
      }),
    ]);
  });

  it('renvoie 403 quand le jeton ne peut pas lire les disques', async () => {
    mock
      .proxmox()
      .intercept({ path: '/api2/json/nodes/pve/disks/list', method: 'GET' })
      .reply(403, { data: null });

    await expect(service().getDisks()).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  describe('remount', () => {
    const storexConfig = {
      storage: 'STOREX',
      type: 'dir',
      path: '/mnt/storex',
      is_mountpoint: 'yes',
    };
    const replyStorages = (active: 0 | 1, enabled: 0 | 1 = 1) =>
      mock.replyGet('/nodes/pve/storage', [
        { storage: 'STOREX', type: 'dir', active, enabled },
      ]);

    it('monte le chemin lu dans la config Proxmox, puis vérifie qu’il est actif', async () => {
      const runner = hostMount(true);
      replyStorages(0);
      mock.replyGet('/storage', [storexConfig]);
      replyStorages(1);

      await service(runner).remount('STOREX');

      expect(runner.mount).toHaveBeenCalledWith('/mnt/storex');
    });

    it('ne fait rien si le stockage est déjà monté', async () => {
      const runner = hostMount(true);
      replyStorages(1);
      mock.replyGet('/storage', [storexConfig]);

      await service(runner).remount('STOREX');

      expect(runner.mount).not.toHaveBeenCalled();
    });

    it('signale un montage que Proxmox ne voit toujours pas', async () => {
      replyStorages(0);
      mock.replyGet('/storage', [storexConfig]);
      replyStorages(0);

      await expect(
        service(hostMount(true)).remount('STOREX'),
      ).rejects.toBeInstanceOf(BadGatewayException);
    });

    it('refuse un stockage inconnu, désactivé ou sans is_mountpoint', async () => {
      replyStorages(0);
      mock.replyGet('/storage', [storexConfig]);
      await expect(
        service(hostMount(true)).remount('autre'),
      ).rejects.toBeInstanceOf(NotFoundException);

      replyStorages(0, 0);
      mock.replyGet('/storage', [storexConfig]);
      await expect(
        service(hostMount(true)).remount('STOREX'),
      ).rejects.toBeInstanceOf(ConflictException);

      replyStorages(0);
      mock.replyGet('/storage', [
        { storage: 'STOREX', type: 'dir', path: '/mnt/storex' },
      ]);
      await expect(
        service(hostMount(true)).remount('STOREX'),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('répond 503 sans appeler Proxmox quand le remontage n’est pas configuré', async () => {
      await expect(service().remount('STOREX')).rejects.toBeInstanceOf(
        ServiceUnavailableException,
      );
    });
  });
});
