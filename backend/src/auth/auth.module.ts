import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Env } from '../config/env.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';

const TOKEN_AUDIENCE = 'homelab-dashboard';

// Essais de connexion par minute. Toutes les requêtes arrivent du serveur SvelteKit,
// donc la limite vaut pour l'ensemble des visiteurs : c'est voulu pour un compte unique.
export const LOGIN_ATTEMPTS_PER_MINUTE = 5;

@Module({
  imports: [
    // Garde global : toute route exige un jeton valide, sauf celles marquées @Public()
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('AUTH_JWT_SECRET', { infer: true }),
          ttl: config.get('AUTH_SESSION_TTL', { infer: true }) as Duration,
          issuer: TOKEN_AUDIENCE,
          audience: TOKEN_AUDIENCE,
        },
        // Pas de jeton de rafraîchissement : rien à stocker, on se reconnecte à l'expiration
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
