import type { ContainerDetailDto, NodeOverviewDto } from '@homelab/shared';
import {
  type INestApplication,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { ProxmoxService } from '../src/proxmox/proxmox.service.js';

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
  // Le service est remplacé : on teste la route telle que le front la voit, sans appeler Proxmox
  const proxmox = {
    getOverview: vi.fn<() => Promise<NodeOverviewDto>>(),
    getContainer: vi.fn<(id: number) => Promise<ContainerDetailDto>>(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(ProxmoxService)
      .useValue(proxmox)
      .compile();

    app = configureApp(moduleRef.createNestApplication());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api/proxmox/overview renvoie la vue du nœud', async () => {
    proxmox.getOverview.mockResolvedValueOnce(overview);

    const res = await request(app.getHttpServer())
      .get('/api/proxmox/overview')
      .expect(200);

    expect(res.body).toEqual(overview);
  });

  it('GET /api/proxmox/overview renvoie 503 quand Proxmox est injoignable', async () => {
    proxmox.getOverview.mockRejectedValueOnce(
      new ServiceUnavailableException('Proxmox injoignable'),
    );

    const res = await request(app.getHttpServer())
      .get('/api/proxmox/overview')
      .expect(503);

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
        unprivileged: true,
        startOnBoot: true,
        features: [],
        tags: [],
        nameserver: null,
        searchDomain: null,
        description: null,
      },
    };

    it('renvoie 200 et la fiche du conteneur', async () => {
      proxmox.getContainer.mockResolvedValueOnce(detail);

      const res = await request(app.getHttpServer())
        .get('/api/proxmox/containers/101')
        .expect(200);

      expect(res.body).toEqual(detail);
      expect(proxmox.getContainer).toHaveBeenLastCalledWith(101);
    });

    it("renvoie 404 quand le conteneur n'existe pas sur le nœud", async () => {
      proxmox.getContainer.mockRejectedValueOnce(
        new NotFoundException('Conteneur 999 introuvable sur le nœud pve-test'),
      );

      const res = await request(app.getHttpServer())
        .get('/api/proxmox/containers/999')
        .expect(404);

      expect(res.body).toMatchObject({
        statusCode: 404,
        message: 'Conteneur 999 introuvable sur le nœud pve-test',
      });
    });

    it("renvoie 400 sans appeler Proxmox quand l'id n'est pas un nombre", async () => {
      proxmox.getContainer.mockClear();

      await request(app.getHttpServer())
        .get('/api/proxmox/containers/jellyfin')
        .expect(400);

      expect(proxmox.getContainer).not.toHaveBeenCalled();
    });

    it('renvoie 503 quand Proxmox est injoignable', async () => {
      proxmox.getContainer.mockRejectedValueOnce(
        new ServiceUnavailableException('Proxmox injoignable'),
      );

      const res = await request(app.getHttpServer())
        .get('/api/proxmox/containers/101')
        .expect(503);

      expect(res.body).toMatchObject({
        statusCode: 503,
        message: 'Proxmox injoignable',
      });
    });
  });

  it("n'expose pas la route sans le préfixe /api", async () => {
    await request(app.getHttpServer()).get('/proxmox/overview').expect(404);
  });
});
