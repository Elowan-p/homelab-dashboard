import {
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
import { loginSchema } from './login.schema.js';

/** Routes de connexion, sous `/api/auth`. */
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
  ) {}

  /**
   * `POST /api/auth/login` : vérifie les identifiants et délivre un JWT.
   * Route publique, limitée à quelques tentatives par minute et par IP.
   *
   * @param credentials - Identifiant et mot de passe, validés par {@link loginSchema}.
   * @returns Le jeton, sa durée de validité et le nom de l'utilisateur.
   * @throws `BadRequestException` (400) si un champ manque ou n'est pas une chaîne.
   * @throws `UnauthorizedException` (401) si les identifiants sont faux.
   */
  @Public()
  @UseGuards(ThrottlerGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: loginSchema }) credentials: LoginRequestDto,
  ): Promise<LoginResponseDto> {
    const user = await this.auth.verify(
      credentials.username,
      credentials.password,
    );
    if (!user) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }
    const { accessToken, expiresIn } = await this.tokens.issue(user.username, {
      method: 'password',
    });
    return { accessToken, expiresIn, username: user.username };
  }

  /**
   * `GET /api/auth/me` : renvoie l'utilisateur du jeton envoyé.
   *
   * @param user - Utilisateur authentifié par le provider `JwtAuth`.
   */
  @Get('me')
  me(@CurrentUser() user: User): CurrentUserDto {
    return { username: user.username };
  }
}
