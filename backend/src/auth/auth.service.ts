import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import type { Env } from '../config/env.js';
import type { User } from './auth.types.js';

@Injectable()
export class AuthService {
  private readonly username: string;
  private readonly passwordHash: string;

  constructor(
    config: ConfigService<Env, true>,
    private readonly passwordHasher: PasswordHasher,
  ) {
    this.username = config.get('AUTH_USERNAME', { infer: true });
    this.passwordHash = config.get('AUTH_PASSWORD_HASH', { infer: true });
  }

  /** Le compte, ou null si l'identifiant ou le mot de passe est faux. */
  async verify(username: string, password: string): Promise<User | null> {
    const known = username === this.username;
    // Identifiant inconnu : verify() contrôle un hash factice, la réponse prend le même temps
    const valid = await this.passwordHasher.verify(
      password,
      known ? this.passwordHash : undefined,
    );
    return valid && known ? { username: this.username } : null;
  }

  /** Le compte désigné par un jeton, tant qu'il existe encore (AUTH_USERNAME inchangé). */
  findByUsername(username: string | undefined): User | null {
    return username === this.username ? { username: this.username } : null;
  }
}
