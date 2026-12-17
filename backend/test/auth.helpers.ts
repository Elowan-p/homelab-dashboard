import type { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import request from 'supertest';
import type { App } from 'supertest/types.js';

export async function signedInAgent(app: INestApplication<App>) {
  const { accessToken } = await app.get(TokenService).issue('admin');
  return request
    .agent(app.getHttpServer())
    .set('Authorization', `Bearer ${accessToken}`);
}
