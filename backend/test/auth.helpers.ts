import type { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import request from 'supertest';
import type { App } from 'supertest/types.js';

// Client Supertest déjà connecté sous AUTH_USERNAME (vitest.config.e2e.ts), sans passer par /auth/login
export async function signedInAgent(app: INestApplication<App>) {
  const { accessToken } = await app.get(TokenService).issue('admin');
  return request
    .agent(app.getHttpServer())
    .set('Authorization', `Bearer ${accessToken}`);
}
