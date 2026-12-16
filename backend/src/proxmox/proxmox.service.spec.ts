import {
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
};

const config = {
  get: (key: keyof Env) => env[key],
} as unknown as ConfigService<Env, true>;

const LXC = '/api2/json/nodes/pve/lxc';

describe('ProxmoxService.getContainer', () => {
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
