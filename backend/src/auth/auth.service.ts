import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PasswordHasher } from '@nestjs/authentication';
import type { Env } from '../config/env.js';
import type { User } from './auth.types.js';

/**
 * Gère l'unique compte du dashboard, défini dans `.env` par `AUTH_USERNAME`
 * et `AUTH_PASSWORD_HASH` (voir `npm run auth:setup`).
 */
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

  /**
   * Vérifie un couple identifiant / mot de passe. Le mot de passe est haché
   * même si l'identifiant est inconnu, pour que la durée de la réponse ne
   * révèle pas quels identifiants existent.
   *
   * @param username - Identifiant saisi.
   * @param password - Mot de passe saisi, en clair.
   * @returns L'utilisateur si les deux sont bons, sinon `null`.
   */
  async verify(username: string, password: string): Promise<User | null> {
    const known = username === this.username;
    const valid = await this.passwordHasher.verify(
      password,
      known ? this.passwordHash : undefined,
    );
    return valid && known ? { username: this.username } : null;
  }

  /**
   * Retrouve l'utilisateur désigné par le `sub` d'un JWT.
   *
   * @param username - Valeur du claim `sub`, absente sur un jeton malformé.
   * @returns L'utilisateur s'il correspond au compte configuré, sinon `null`.
   */
  findByUsername(username: string | undefined): User | null {
    return username === this.username ? { username: this.username } : null;
  }
}
