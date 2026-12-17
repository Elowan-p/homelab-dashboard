import type { INestApplication } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import {
  type Dispatcher,
  getGlobalDispatcher,
  MockAgent,
  setGlobalDispatcher,
} from 'undici';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { signedInAgent } from './auth.helpers.js';

const PROXMOX = 'https://proxmox.test:8006';
const LXC = '/api2/json/nodes/pve-test/lxc';
const UPID =
  'UPID:pve-test:0001A2B3:0C4D5E6F:6763F0A1:vzstart:105:test@pve!e2e:';

describe('Actions sur les conteneurs (e2e)', () => {
  let app: INestApplication<App>;
  let api: Awaited<ReturnType<typeof signedInAgent>>;
  let previousDispatcher: Dispatcher;
  let agent: MockAgent;

  const proxmox = () => agent.get(PROXMOX);
  const containers = (list: unknown[]) =>
    proxmox()
      .intercept({ path: LXC, method: 'GET' })
      .reply(200, { data: list });
  const post = (id: number, action: string) =>
    api.post(`/api/proxmox/containers/${id}/actions`).send({ action });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
    api = await signedInAgent(app);
  });

  beforeEach(() => {
    previousDispatcher = getGlobalDispatcher();
    agent = new MockAgent();
    agent.disableNetConnect();
    setGlobalDispatcher(agent);
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    setGlobalDispatcher(previousDispatcher);
    await agent.close();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/proxmox/containers/:id/actions', () => {
    it('renvoie 202 et l’identifiant de la tâche Proxmox', async () => {
      containers([{ vmid: 105, status: 'stopped' }]);
      proxmox()
        .intercept({ path: `${LXC}/105/status/start`, method: 'POST' })
        .reply(200, { data: UPID });

      const res = await post(105, 'start').expect(202);

      expect(res.body).toEqual({ taskId: UPID });
      agent.assertNoPendingInterceptors();
    });

    it.each([
      ['une action inconnue', { action: 'destroy' }],
      ['un corps sans action', {}],
    ])('renvoie 400 sans appeler Proxmox pour %s', async (_label, body) => {
      const res = await api
        .post('/api/proxmox/containers/105/actions')
        .send(body)
        .expect(400);

      expect(res.body.message).toBe(
        'Action inconnue : attendu start, shutdown, stop, reboot',
      );
    });

    it('renvoie 409 pour démarrer un conteneur qui tourne déjà', async () => {
      containers([{ vmid: 105, status: 'running' }]);

      const res = await post(105, 'start').expect(409);

      expect(res.body.message).toBe(
        'Action « start » impossible : le conteneur 105 est déjà démarré',
      );
    });

    it('renvoie 403 sans appeler Proxmox pour un conteneur protégé', async () => {
      const res = await post(100, 'reboot').expect(403);

      expect(res.body.message).toBe(
        "Le conteneur 100 est protégé : le dashboard n'agit pas dessus",
      );
    });

    it('renvoie 403 quand Proxmox refuse faute de droits', async () => {
      containers([{ vmid: 105, status: 'running' }]);
      proxmox()
        .intercept({ path: `${LXC}/105/status/stop`, method: 'POST' })
        .reply(403, { data: null });

      const res = await post(105, 'stop').expect(403);

      expect(res.body.message).toMatch(
        /^Proxmox refuse : le jeton du dashboard n'a pas les droits nécessaires/,
      );
    });
  });

  describe('PUT /api/proxmox/containers/:id/config', () => {
    const put = (id: number, body: unknown) =>
      api.put(`/api/proxmox/containers/${id}/config`).send(body as object);

    it('renvoie 204 et n’envoie à Proxmox que les champs demandés, à son format', async () => {
      containers([{ vmid: 105, status: 'running' }]);
      let sent = '';
      proxmox()
        .intercept({
          path: `${LXC}/105/config`,
          method: 'PUT',
          body: (body) => {
            sent = body;
            return true;
          },
        })
        .reply(200, { data: null });

      await put(105, { memoryMb: 2048, description: null }).expect(204);

      expect(Object.fromEntries(new URLSearchParams(sent))).toEqual({
        memory: '2048',
        delete: 'description',
      });
      agent.assertNoPendingInterceptors();
    });

    it('renvoie 400 sans appeler Proxmox pour un corps vide', async () => {
      const res = await put(105, {}).expect(400);

      expect(res.body.message).toBe('Aucun champ à modifier');
    });

    it('renvoie 400 sans appeler Proxmox pour un champ inconnu, même accompagné d’un champ valide', async () => {
      const res = await put(105, { cores: 2, rootfs: 'local:8' }).expect(400);

      expect(res.body.message).toMatch(/rootfs/);
    });
  });

  describe('GET /api/proxmox/tasks/:taskId', () => {
    it('lit l’état de la tâche à partir de l’UPID encodé dans l’URL', async () => {
      proxmox()
        .intercept({
          path: `/api2/json/nodes/pve-test/tasks/${encodeURIComponent(UPID)}/status`,
          method: 'GET',
        })
        .reply(200, {
          data: { upid: UPID, status: 'stopped', exitstatus: 'OK' },
        });

      const res = await api
        .get(`/api/proxmox/tasks/${encodeURIComponent(UPID)}`)
        .expect(200);

      expect(res.body).toEqual({ taskId: UPID, state: 'ok', error: null });
    });

    it('renvoie 400 pour un identifiant qui n’est pas un UPID du nœud', async () => {
      await api.get('/api/proxmox/tasks/pas-une-tache').expect(400);
    });
  });

  describe('POST /api/proxmox/storages/:name/remount', () => {
    it('exige une session', async () => {
      await request(app.getHttpServer())
        .post('/api/proxmox/storages/STOREX/remount')
        .expect(401);
    });

    it('renvoie 503 sans appeler Proxmox quand le remontage SSH n’est pas configuré', async () => {
      const res = await api
        .post('/api/proxmox/storages/STOREX/remount')
        .expect(503);

      expect(res.body.message).toContain('REMOUNT_SSH_TARGET');
    });
  });
});
