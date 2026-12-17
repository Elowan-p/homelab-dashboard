import { ForbiddenException } from '@nestjs/common';
import { useMockProxmox } from '../proxmox/proxmox.testing.js';
import { StorageService } from './storage.service.js';

describe('StorageService', () => {
  const mock = useMockProxmox();
  const service = () => new StorageService(mock.client());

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
});
