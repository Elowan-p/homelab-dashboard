import {
  ConflictException,
  ForbiddenException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  TEST_AUTH_HEADER,
  testConfig,
  useMockProxmox,
} from '../proxmox/proxmox.testing.js';
import { ContainersService } from './containers.service.js';

const LXC = '/nodes/pve/lxc';

const mock = useMockProxmox();
const service = () => new ContainersService(mock.client(), testConfig);
/** Répond à un `GET` sous `/nodes/pve/lxc`. */
const reply = (path: string, data: unknown) =>
  mock.replyGet(`${LXC}${path}`, data);

describe('ContainersService.getContainer', () => {
  it('assemble la fiche d’un conteneur en marche, avec ses montages et ses IP', async () => {
    reply('', [
      { vmid: 101, name: 'adguard', status: 'running' },
      { vmid: 105, name: 'jellyfin', status: 'running' },
    ]);
    reply('/105/status/current', {
      vmid: 105,
      name: 'jellyfin',
      status: 'running',
      cpu: 0.05,
      mem: 1_000,
      maxmem: 4_000,
      uptime: 120,
    });
    reply('/105/config', {
      hostname: 'jellyfin',
      rootfs: 'local-lvm:vm-105-disk-0,size=8G',
      mp0: '/mnt/storex,mp=/media/storex',
      net0: 'name=eth0,bridge=vmbr0,hwaddr=BC:24:11:AA:BB:CC,ip=dhcp,type=veth',
    });
    reply('/105/interfaces', [{ name: 'eth0', inet: '192.168.1.50/24' }]);

    const detail = await service().getContainer(105);

    expect(detail).toMatchObject({ id: 105, name: 'jellyfin', running: true });
    expect(detail.mountPoints).toContainEqual(
      expect.objectContaining({
        source: '/mnt/storex',
        path: '/media/storex',
      }),
    );
    expect(detail.interfaces[0].addresses).toEqual(['192.168.1.50/24']);
    mock.agent().assertNoPendingInterceptors();
  });

  it('renvoie 404 sans autre appel si le conteneur n’existe pas sur le nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(service().getContainer(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    mock.agent().assertNoPendingInterceptors();
  });

  it('ne demande pas les interfaces d’un conteneur arrêté', async () => {
    reply('', [{ vmid: 105, status: 'stopped' }]);
    reply('/105/status/current', { vmid: 105, status: 'stopped' });
    reply('/105/config', { net0: 'name=eth0,bridge=vmbr0,ip=dhcp' });

    const detail = await service().getContainer(105);

    expect(detail.running).toBe(false);
    expect(detail.interfaces).toEqual([
      expect.objectContaining({ name: 'eth0', addresses: [] }),
    ]);
  });

  it('affiche la fiche même si la lecture des interfaces échoue', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    reply('/105/status/current', { vmid: 105, status: 'running' });
    reply('/105/config', { net0: 'name=eth0,bridge=vmbr0,ip=dhcp' });
    mock
      .proxmox()
      .intercept({ path: `/api2/json${LXC}/105/interfaces`, method: 'GET' })
      .reply(500, { data: null });

    const detail = await service().getContainer(105);

    expect(detail.interfaces[0].addresses).toEqual([]);
  });

  it('renvoie 503 quand Proxmox répond en erreur sur la config', async () => {
    reply('', [{ vmid: 105, status: 'stopped' }]);
    reply('/105/status/current', { vmid: 105, status: 'stopped' });
    mock
      .proxmox()
      .intercept({ path: `/api2/json${LXC}/105/config`, method: 'GET' })
      .reply(500, { data: null });

    await expect(service().getContainer(105)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

describe('ContainersService.getMetrics', () => {
  it('demande l’historique moyenné de la période choisie', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    reply('/105/rrddata?timeframe=day&cf=AVERAGE', [
      { time: 60, cpu: 0.1, mem: 1, maxmem: 2, netin: 3, netout: 4 },
      { time: 120 },
    ]);

    const points = await service().getMetrics(105, 'day');

    expect(points).toEqual([expect.objectContaining({ cpuPercent: 10 })]);
    mock.agent().assertNoPendingInterceptors();
  });

  it('renvoie 404 sans lire l’historique d’un conteneur absent du nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(service().getMetrics(999, 'hour')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    mock.agent().assertNoPendingInterceptors();
  });
});

describe('ContainersService.runAction', () => {
  const UPID =
    'UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzshutdown:105:dash@pve!ro:';

  it('lance l’action par un POST et renvoie l’identifiant de la tâche', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    mock
      .proxmox()
      .intercept({
        path: `/api2/json${LXC}/105/status/shutdown`,
        method: 'POST',
        headers: { authorization: TEST_AUTH_HEADER },
      })
      .reply(200, { data: UPID });

    await expect(service().runAction(105, 'shutdown')).resolves.toEqual({
      taskId: UPID,
    });
    mock.agent().assertNoPendingInterceptors();
  });

  it('renvoie 409 sans rien lancer quand on démarre un conteneur déjà en marche', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);

    const action = service().runAction(105, 'start');

    await expect(action).rejects.toBeInstanceOf(ConflictException);
    await expect(action).rejects.toThrow('déjà démarré');
  });

  it('renvoie 403 sans appeler Proxmox pour un conteneur protégé', async () => {
    await expect(service().runAction(100, 'reboot')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('renvoie 404 pour un conteneur absent du nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(service().runAction(105, 'stop')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('ContainersService.updateConfig', () => {
  it('envoie seulement les champs modifiés, au format Proxmox', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    mock
      .proxmox()
      .intercept({
        path: `/api2/json${LXC}/105/config`,
        method: 'PUT',
        body: 'memory=1024&onboot=1&delete=description',
      })
      .reply(200, { data: null });

    await service().updateConfig(105, {
      memoryMb: 1024,
      onBoot: true,
      description: null,
    });
    mock.agent().assertNoPendingInterceptors();
  });

  it('renvoie 403 sans appeler Proxmox pour un conteneur protégé', async () => {
    await expect(
      service().updateConfig(100, { cores: 2 }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
