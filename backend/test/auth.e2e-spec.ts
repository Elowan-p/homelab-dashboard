import type { INestApplication } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { LOGIN_ATTEMPTS_PER_MINUTE } from '../src/auth/auth.module.js';
import { NodeService } from '../src/node/node.service.js';

const USERNAME = 'admin';
const PASSWORD = 'e2e-password';

describe('Authentification (e2e)', () => {
  let app: INestApplication<App>;
  const node = { getOverview: vi.fn() };

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher)
      .useValue(new PasswordHasher({ logN: 10 }))
      .overrideProvider(NodeService)
      .useValue(node)
      .compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
    node.getOverview.mockResolvedValue({ name: 'pve-test' });
  });

  afterEach(async () => {
    await app.close();
  });

  const login = (username: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username, password });

  it('connecte le compte puis ouvre les routes protégées avec le jeton', async () => {
    const res = await login(USERNAME, PASSWORD).expect(200);
    expect(res.body).toMatchObject({ username: USERNAME });
    expect(res.body.expiresIn).toBeGreaterThan(0);

    const bearer = `Bearer ${res.body.accessToken}`;
    await request(app.getHttpServer())
      .get('/api/proxmox/overview')
      .set('Authorization', bearer)
      .expect(200);
    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', bearer)
      .expect(200);
    expect(me.body).toEqual({ username: USERNAME });
  });

  it.each([
    ['un mauvais mot de passe', USERNAME, 'pas-le-bon'],
    ['un identifiant inconnu', 'root', PASSWORD],
  ])('répond pareil pour %s', async (_label, username, password) => {
    const res = await login(username, password).expect(401);
    expect(res.body.message).toBe('Identifiant ou mot de passe incorrect');
    expect(res.body.accessToken).toBeUndefined();
  });

  it('refuse un corps incomplet', async () => {
    const res = await login(USERNAME, '').expect(400);
    expect(res.body.message).toBe('password : champ requis');
  });

  it('refuse un identifiant qui n’est pas une chaîne', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ username: 42, password: PASSWORD })
      .expect(400);
    expect(res.body.message).toBe('username : texte attendu');
  });

  it('refuse les routes Proxmox sans jeton ou avec un jeton invalide', async () => {
    await request(app.getHttpServer()).get('/api/proxmox/overview').expect(401);
    await request(app.getHttpServer())
      .post('/api/proxmox/containers/105/actions')
      .send({ action: 'start' })
      .expect(401);
    await request(app.getHttpServer())
      .get('/api/proxmox/overview')
      .set('Authorization', 'Bearer pas.un.jeton')
      .expect(401);
    expect(node.getOverview).not.toHaveBeenCalled();
  });

  it('bloque les essais de connexion au-delà de la limite', async () => {
    for (let i = 0; i < LOGIN_ATTEMPTS_PER_MINUTE; i++) {
      await login(USERNAME, 'pas-le-bon').expect(401);
    }
    await login(USERNAME, PASSWORD).expect(429);
  });
});
