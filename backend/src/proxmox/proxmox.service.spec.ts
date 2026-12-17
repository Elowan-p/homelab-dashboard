import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import {
  type Dispatcher,
  getGlobalDispatcher,
  MockAgent,
  setGlobalDispatcher,
} from 'undici';
import type { Env } from '../config/env.js';
import { ProxmoxService } from './proxmox.service.js';

const env: Env = {
  PORT: 3000,
  PROXMOX_URL: 'https://proxmox.test:8006',
  PROXMOX_NODE: 'pve',
  PROXMOX_TOKEN_ID: 'dash@pve!ro',
  PROXMOX_TOKEN_SECRET: 's3cret',
  PROXMOX_INSECURE_TLS: false,
  PROTECTED_VMIDS: [100],
  AUTH_USERNAME: 'admin',
  AUTH_PASSWORD_HASH: '$scrypt$test',
  AUTH_JWT_SECRET: 'x'.repeat(32),
  AUTH_SESSION_TTL: '12h',
};

const config = {
  get: (key: keyof Env) => env[key],
} as unknown as ConfigService<Env, true>;

const LXC = '/api2/json/nodes/pve/lxc';

let previousDispatcher: Dispatcher;
let agent: MockAgent;
let service: ProxmoxService;

// Sans PROXMOX_INSECURE_TLS, le service ne fixe pas de dispatcher : fetch d'undici passe par le dispatcher global
beforeEach(() => {
  previousDispatcher = getGlobalDispatcher();
  agent = new MockAgent();
  agent.disableNetConnect();
  setGlobalDispatcher(agent);
  service = new ProxmoxService(config);
  vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
});

afterEach(async () => {
  setGlobalDispatcher(previousDispatcher);
  await agent.close();
  vi.restoreAllMocks();
});

const proxmox = () => agent.get(env.PROXMOX_URL);

const reply = (path: string, data: unknown) =>
  proxmox()
    .intercept({
      path: `${LXC}${path}`,
      method: 'GET',
      headers: { authorization: 'PVEAPIToken=dash@pve!ro=s3cret' },
    })
    .reply(200, { data });

describe('ProxmoxService.getContainer', () => {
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

    const detail = await service.getContainer(105);

    expect(detail).toMatchObject({ id: 105, name: 'jellyfin', running: true });
    expect(detail.mountPoints).toContainEqual(
      expect.objectContaining({
        source: '/mnt/storex',
        path: '/media/storex',
      }),
    );
    expect(detail.interfaces[0].addresses).toEqual(['192.168.1.50/24']);
    agent.assertNoPendingInterceptors();
  });

  it('renvoie 404 sans autre appel si le conteneur n’existe pas sur le nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(service.getContainer(999)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    // disableNetConnect fait échouer tout appel non prévu : seule la liste a été demandée
    agent.assertNoPendingInterceptors();
  });

  it('ne demande pas les interfaces d’un conteneur arrêté', async () => {
    reply('', [{ vmid: 105, status: 'stopped' }]);
    reply('/105/status/current', { vmid: 105, status: 'stopped' });
    reply('/105/config', { net0: 'name=eth0,bridge=vmbr0,ip=dhcp' });

    const detail = await service.getContainer(105);

    expect(detail.running).toBe(false);
    expect(detail.interfaces).toEqual([
      expect.objectContaining({ name: 'eth0', addresses: [] }),
    ]);
  });

  it('affiche la fiche même si la lecture des interfaces échoue', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    reply('/105/status/current', { vmid: 105, status: 'running' });
    reply('/105/config', { net0: 'name=eth0,bridge=vmbr0,ip=dhcp' });
    proxmox()
      .intercept({ path: `${LXC}/105/interfaces`, method: 'GET' })
      .reply(500, { data: null });

    const detail = await service.getContainer(105);

    expect(detail.interfaces[0].addresses).toEqual([]);
  });

  it('renvoie 503 quand Proxmox répond en erreur sur la config', async () => {
    reply('', [{ vmid: 105, status: 'stopped' }]);
    reply('/105/status/current', { vmid: 105, status: 'stopped' });
    proxmox()
      .intercept({ path: `${LXC}/105/config`, method: 'GET' })
      .reply(500, { data: null });

    await expect(service.getContainer(105)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('renvoie 503 quand Proxmox est injoignable', async () => {
    proxmox()
      .intercept({ path: LXC, method: 'GET' })
      .replyWithError(new Error('connect ECONNREFUSED'));

    await expect(service.getContainer(105)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

describe('ProxmoxService.runAction', () => {
  const UPID =
    'UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzshutdown:105:dash@pve!ro:';

  it('lance l’action par un POST et renvoie l’identifiant de la tâche', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    proxmox()
      .intercept({
        path: `${LXC}/105/status/shutdown`,
        method: 'POST',
        headers: { authorization: 'PVEAPIToken=dash@pve!ro=s3cret' },
      })
      .reply(200, { data: UPID });

    await expect(service.runAction(105, 'shutdown')).resolves.toEqual({
      taskId: UPID,
    });
    agent.assertNoPendingInterceptors();
  });

  it('renvoie 409 sans rien lancer quand on démarre un conteneur déjà en marche', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);

    const action = service.runAction(105, 'start');

    await expect(action).rejects.toBeInstanceOf(ConflictException);
    await expect(action).rejects.toThrow('déjà démarré');
  });

  it('renvoie 403 sans appeler Proxmox pour un conteneur protégé', async () => {
    // disableNetConnect : le moindre appel à Proxmox ferait échouer le test avec une autre erreur
    await expect(service.runAction(100, 'reboot')).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('renvoie 403 avec un message clair quand le jeton n’a pas les droits', async () => {
    reply('', [{ vmid: 105, status: 'stopped' }]);
    // Le vrai Proxmox précise la raison dans la ligne de statut (« Permission check failed … ») ;
    // MockAgent ne sait envoyer que le texte standard « Forbidden », repris entre parenthèses
    proxmox()
      .intercept({ path: `${LXC}/105/status/start`, method: 'POST' })
      .reply(403, { data: null });

    const action = service.runAction(105, 'start');

    await expect(action).rejects.toBeInstanceOf(ForbiddenException);
    await expect(action).rejects.toThrow(
      "Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires (Forbidden)",
    );
  });

  it('renvoie 404 pour un conteneur absent du nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(service.runAction(105, 'stop')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});

describe('ProxmoxService.getTask', () => {
  const UPID = 'UPID:pve:0001A2B3:0C4D5E6F:6763F0A1:vzstart:105:dash@pve!ro:';
  // Les « : » et le « @ » éventuel de l'UPID sont encodés dans le chemin envoyé à Proxmox
  const TASK_PATH = `/api2/json/nodes/pve/tasks/${encodeURIComponent(UPID)}/status`;

  const replyTask = (data: unknown) =>
    proxmox()
      .intercept({ path: TASK_PATH, method: 'GET' })
      .reply(200, { data });

  it('signale une tâche en cours', async () => {
    replyTask({ upid: UPID, status: 'running' });

    await expect(service.getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'running',
      error: null,
    });
  });

  it('signale une tâche terminée avec succès', async () => {
    replyTask({ upid: UPID, status: 'stopped', exitstatus: 'OK' });

    await expect(service.getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'ok',
      error: null,
    });
  });

  it('remonte le message d’une tâche en erreur', async () => {
    replyTask({
      upid: UPID,
      status: 'stopped',
      exitstatus: "startup for container '105' failed",
    });

    await expect(service.getTask(UPID)).resolves.toEqual({
      taskId: UPID,
      state: 'error',
      error: "startup for container '105' failed",
    });
  });

  it.each([
    ['une chaîne quelconque', '../../nodes/pve/status'],
    ['une tâche d’un autre nœud', UPID.replace(':pve:', ':pve2:')],
  ])('renvoie 400 sans appeler Proxmox pour %s', async (_label, taskId) => {
    await expect(service.getTask(taskId)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('ProxmoxService.getContainerMetrics', () => {
  it('demande l’historique moyenné de la période choisie', async () => {
    reply('', [{ vmid: 105, status: 'running' }]);
    reply('/105/rrddata?timeframe=day&cf=AVERAGE', [
      { time: 60, cpu: 0.1, mem: 1, maxmem: 2, netin: 3, netout: 4 },
      { time: 120 },
    ]);

    const points = await service.getContainerMetrics(105, 'day');

    expect(points).toEqual([expect.objectContaining({ cpuPercent: 10 })]);
    agent.assertNoPendingInterceptors();
  });

  it('renvoie 404 sans lire l’historique d’un conteneur absent du nœud', async () => {
    reply('', [{ vmid: 101, status: 'running' }]);

    await expect(
      service.getContainerMetrics(999, 'hour'),
    ).rejects.toBeInstanceOf(NotFoundException);
    agent.assertNoPendingInterceptors();
  });
});

describe('ProxmoxService.getNodeMetrics', () => {
  it('demande l’historique du nœud', async () => {
    proxmox()
      .intercept({
        path: '/api2/json/nodes/pve/rrddata?timeframe=week&cf=AVERAGE',
        method: 'GET',
      })
      .reply(200, {
        data: [
          {
            time: 60,
            cpu: 0.5,
            memused: 1,
            memtotal: 2,
            netin: 3,
            netout: 4,
          },
        ],
      });

    expect(await service.getNodeMetrics('week')).toHaveLength(1);
    agent.assertNoPendingInterceptors();
  });
});

describe('ProxmoxService disques et stockages', () => {
  const replyAt = (path: string, data: unknown) =>
    proxmox()
      .intercept({ path: `/api2/json${path}`, method: 'GET' })
      .reply(200, { data });

  it('lit les disques du nœud configuré', async () => {
    replyAt('/nodes/pve/disks/list', [
      { devpath: '/dev/sdb', size: 2, type: 'usb', health: 'UNKNOWN' },
      { devpath: '/dev/sda', size: 1, type: 'ssd', health: 'PASSED' },
    ]);

    const disks = await service.getDisks();

    expect(disks.map((d) => [d.devPath, d.health])).toEqual([
      ['/dev/sda', 'ok'],
      ['/dev/sdb', 'unknown'],
    ]);
  });

  it("croise l'état du nœud avec la configuration des stockages", async () => {
    replyAt('/nodes/pve/storage', [
      { storage: 'STOREX', type: 'dir', active: 0, enabled: 1 },
    ]);
    replyAt('/storage', [
      {
        storage: 'STOREX',
        type: 'dir',
        path: '/mnt/storex',
        is_mountpoint: 'yes',
      },
    ]);

    expect(await service.getStorages()).toEqual([
      expect.objectContaining({
        name: 'STOREX',
        active: false,
        path: '/mnt/storex',
        isMountpoint: true,
      }),
    ]);
  });

  it('renvoie 403 quand le jeton ne peut pas lire les disques', async () => {
    proxmox()
      .intercept({ path: '/api2/json/nodes/pve/disks/list', method: 'GET' })
      .reply(403, { data: null });

    await expect(service.getDisks()).rejects.toBeInstanceOf(ForbiddenException);
  });
});
