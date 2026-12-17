import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser, Public, TokenService } from '@nestjs/authentication';
import { ThrottlerGuard } from '@nestjs/throttler';
import type {
  CurrentUserDto,
  LoginRequestDto,
  LoginResponseDto,
} from '@homelab/shared';
import { AuthService } from './auth.service.js';
import type { User } from './auth.types.js';

const MAX_FIELD_LENGTH = 1024;

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() body: unknown): Promise<LoginResponseDto> {
    const { username, password } = parseCredentials(body);
    const user = await this.auth.verify(username, password);
    if (!user) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }
    const { accessToken, expiresIn } = await this.tokens.issue(user.username, {
      method: 'password',
    });
    return { accessToken, expiresIn, username: user.username };
  }

  @Get('me')
  me(@CurrentUser() user: User): CurrentUserDto {
    return { username: user.username };
  }
}

function parseCredentials(body: unknown): LoginRequestDto {
  const { username, password } = (body ?? {}) as Record<string, unknown>;
  const valid = (value: unknown): value is string =>
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_FIELD_LENGTH;
  if (!valid(username) || !valid(password)) {
    throw new BadRequestException('Identifiant et mot de passe requis');
  }
  return { username, password };
}
