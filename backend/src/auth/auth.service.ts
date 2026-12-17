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

  async verify(username: string, password: string): Promise<User | null> {
    const known = username === this.username;
    const valid = await this.passwordHasher.verify(
      password,
      known ? this.passwordHash : undefined,
    );
    return valid && known ? { username: this.username } : null;
  }

  findByUsername(username: string | undefined): User | null {
    return username === this.username ? { username: this.username } : null;
  }
}
