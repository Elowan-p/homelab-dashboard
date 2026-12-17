import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

/** Émetteur et audience des JWT : un jeton d'une autre application est refusé. */
const TOKEN_AUDIENCE = 'homelab-dashboard';

/** Tentatives de connexion autorisées par minute et par IP. */
export const LOGIN_ATTEMPTS_PER_MINUTE = 5;

/**
 * Authentification par JWT signé avec `AUTH_JWT_SECRET`, valable
 * `AUTH_SESSION_TTL`, et limitation des tentatives de connexion.
 */
@Module({
  imports: [
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('AUTH_JWT_SECRET', { infer: true }),
          ttl: config.get('AUTH_SESSION_TTL', { infer: true }) as Duration,
          issuer: TOKEN_AUDIENCE,
          audience: TOKEN_AUDIENCE,
        },
        refreshToken: false,
      }),
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: LOGIN_ATTEMPTS_PER_MINUTE }],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuth],
})
export class AuthModule {}
