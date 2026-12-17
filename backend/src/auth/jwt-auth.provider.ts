import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { AuthService } from './auth.service.js';
import type { User } from './auth.types.js';

/**
 * Authentifie chaque requête par l'en-tête `Authorization: Bearer <jwt>`.
 * Toutes les routes l'exigent, sauf celles marquées `@Public()`.
 */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  /**
   * Appelée une fois la signature et l'expiration du jeton vérifiées.
   *
   * @param claims - Contenu du JWT, dont `sub` (le nom d'utilisateur).
   * @returns L'utilisateur, ou `null` pour refuser la requête (401).
   */
  validate({ sub }: JwtClaims): User | null {
    return this.auth.findByUsername(sub);
  }
}
