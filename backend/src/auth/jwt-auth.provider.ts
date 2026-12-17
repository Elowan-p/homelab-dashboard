import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  JwtBearerProvider,
  type JwtClaims,
} from '@nestjs/authentication';
import { AuthService } from './auth.service.js';
import type { User } from './auth.types.js';

// Lit « Authorization: Bearer <jwt> », vérifié avec les options accessToken du module
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly auth: AuthService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  // Relu à chaque requête : renommer le compte invalide les jetons déjà émis
  validate({ sub }: JwtClaims): User | null {
    return this.auth.findByUsername(sub);
  }
}
