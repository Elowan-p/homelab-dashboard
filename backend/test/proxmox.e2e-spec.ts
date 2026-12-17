import type {
  ContainerDetailDto,
  MetricPointDto,
  MetricsTimeframe,
  NodeOverviewDto,
} from '@homelab/shared';
import {
  type INestApplication,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { signedInAgent } from './auth.helpers.js';
import { ContainersService } from '../src/containers/containers.service.js';
import { NodeService } from '../src/node/node.service.js';

const overview: NodeOverviewDto = {
  name: 'pve-test',
  cpuPercent: 12.5,
  memory: { usedBytes: 4_000, totalBytes: 16_000 },
  uptimeSeconds: 3_600,
  containers: [
    {
      id: 101,
      name: 'adguard',
      running: true,
      cpuPercent: 0.4,
      memory: { usedBytes: 100, totalBytes: 512 },
      uptimeSeconds: 600,
    },
  ],
  storages: [{ name: 'local', type: 'dir', active: true, usage: null }],
};

describe('Proxmox (e2e)', () => {
  let app: INestApplication<App>;
  let api: Awaited<ReturnType<typeof signedInAgent>>;
  const node = {
    getOverview: vi.fn<() => Promise<NodeOverviewDto>>(),
    getMetrics:
      vi.fn<(timeframe: MetricsTimeframe) => Promise<MetricPointDto[]>>(),
  };
  const containers = {
    getContainer: vi.fn<(id: number) => Promise<ContainerDetailDto>>(),
    getMetrics:
      vi.fn<
        (id: number, timeframe: MetricsTimeframe) => Promise<MetricPointDto[]>
      >(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(NodeService)
      .useValue(node)
      .overrideProvider(ContainersService)
      .useValue(containers)
      .compile();

    app = configureApp(moduleRef.createNestApplication());
    await app.init();
    api = await signedInAgent(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/proxmox/overview renvoie la vue du nœud', async () => {
    node.getOverview.mockResolvedValueOnce(overview);

    const res = await api.get('/api/proxmox/overview').expect(200);

    expect(res.body).toEqual(overview);
  });

  it('GET /api/proxmox/overview renvoie 503 quand Proxmox est injoignable', async () => {
    node.getOverview.mockRejectedValueOnce(
      new ServiceUnavailableException('Proxmox injoignable'),
    );

    const res = await api.get('/api/proxmox/overview').expect(503);

    expect(res.body).toMatchObject({
      statusCode: 503,
      message: 'Proxmox injoignable',
    });
  });

  describe('GET /api/proxmox/containers/:id', () => {
    const detail: ContainerDetailDto = {
      ...overview.containers[0],
      disk: { usedBytes: 1_000, totalBytes: 8_000 },
      swap: { usedBytes: 0, totalBytes: 512 },
      network: { inBytes: 10, outBytes: 20 },
      interfaces: [],
      mountPoints: [
        {
          key: 'mp0',
          source: '/mnt/storex',
          storage: null,
          path: '/media/storex',
          readOnly: false,
          sizeBytes: null,
        },
      ],
      config: {
        hostname: 'adguard',
        osType: 'debian',
        arch: 'amd64',
        cores: 1,
        memoryMb: 512,
        swapMb: 512,
        unprivileged: true,
        onBoot: true,
        features: [],
        tags: [],
        nameserver: null,
        searchDomain: null,
        description: null,
      },
    };

    it('renvoie 200 et la fiche du conteneur', async () => {
      containers.getContainer.mockResolvedValueOnce(detail);

      const res = await api.get('/api/proxmox/containers/101').expect(200);

      expect(res.body).toEqual(detail);
      expect(containers.getContainer).toHaveBeenLastCalledWith(101);
    });

    it("renvoie 404 quand le conteneur n'existe pas sur le nœud", async () => {
      containers.getContainer.mockRejectedValueOnce(
        new NotFoundException('Conteneur 999 introuvable sur le nœud pve-test'),
      );

      const res = await api.get('/api/proxmox/containers/999').expect(404);

      expect(res.body).toMatchObject({
        statusCode: 404,
        message: 'Conteneur 999 introuvable sur le nœud pve-test',
      });
    });

    it("renvoie 400 sans appeler Proxmox quand l'id n'est pas un nombre", async () => {
      containers.getContainer.mockClear();

      await api.get('/api/proxmox/containers/jellyfin').expect(400);

      expect(containers.getContainer).not.toHaveBeenCalled();
    });

    it('renvoie 503 quand Proxmox est injoignable', async () => {
      containers.getContainer.mockRejectedValueOnce(
        new ServiceUnavailableException('Proxmox injoignable'),
      );

      const res = await api.get('/api/proxmox/containers/101').expect(503);

      expect(res.body).toMatchObject({
        statusCode: 503,
        message: 'Proxmox injoignable',
      });
    });
  });

  describe('historique des mesures', () => {
    const points: MetricPointDto[] = [
      {
        time: 1_734_000_000_000,
        cpuPercent: 4.4,
        memory: { usedBytes: 100, totalBytes: 512 },
        netInBytesPerSecond: 10,
        netOutBytesPerSecond: 20,
      },
    ];

    beforeEach(() => {
      containers.getMetrics.mockReset().mockResolvedValue(points);
      node.getMetrics.mockReset().mockResolvedValue(points);
    });

    it('GET /api/proxmox/containers/:id/metrics transmet la période', async () => {
      const res = await api
        .get('/api/proxmox/containers/101/metrics?timeframe=week')
        .expect(200);

      expect(res.body).toEqual(points);
      expect(containers.getMetrics).toHaveBeenCalledWith(101, 'week');
    });

    it('prend la dernière heure sans paramètre timeframe', async () => {
      await api.get('/api/proxmox/containers/101/metrics').expect(200);
      await api.get('/api/proxmox/node/metrics').expect(200);

      expect(containers.getMetrics).toHaveBeenCalledWith(101, 'hour');
      expect(node.getMetrics).toHaveBeenCalledWith('hour');
    });

    it('GET /api/proxmox/node/metrics renvoie l’historique du nœud', async () => {
      const res = await api
        .get('/api/proxmox/node/metrics?timeframe=day')
        .expect(200);

      expect(res.body).toEqual(points);
      expect(node.getMetrics).toHaveBeenCalledWith('day');
    });

    it.each([
      ['une période inconnue', 'month'],
      ['une période vide', ''],
      ['une période répétée', 'hour&timeframe=day'],
    ])(
      'renvoie 400 sans appeler Proxmox pour %s',
      async (_label, timeframe) => {
        const container = await api
          .get(`/api/proxmox/containers/101/metrics?timeframe=${timeframe}`)
          .expect(400);
        await api
          .get(`/api/proxmox/node/metrics?timeframe=${timeframe}`)
          .expect(400);

        expect(container.body).toMatchObject({
          statusCode: 400,
          message: 'Période inconnue : attendu hour, day, week',
        });
        expect(containers.getMetrics).not.toHaveBeenCalled();
        expect(node.getMetrics).not.toHaveBeenCalled();
      },
    );

    it("renvoie 404 quand le conteneur n'existe pas sur le nœud", async () => {
      containers.getMetrics.mockRejectedValueOnce(
        new NotFoundException('Conteneur 999 introuvable sur le nœud pve-test'),
      );

      await api.get('/api/proxmox/containers/999/metrics').expect(404);
    });
  });

  it("n'expose pas la route sans le préfixe /api", async () => {
    await api.get('/proxmox/overview').expect(404);
  });
});
