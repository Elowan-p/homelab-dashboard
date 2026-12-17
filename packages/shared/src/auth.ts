/** Corps de `POST /api/auth/login`. */
export interface LoginRequestDto {
  username: string;
  password: string;
}

/** Utilisateur connecté, tel que renvoyé par `GET /api/auth/me`. */
export interface CurrentUserDto {
  username: string;
}

/** Jeton de session délivré à la connexion. */
export interface AccessTokenDto {
  /** JWT à envoyer dans l'en-tête `Authorization: Bearer …`. */
  accessToken: string;
  /** Durée de validité du jeton, en secondes. */
  expiresIn: number;
}

/** Réponse de `POST /api/auth/login` : l'utilisateur connecté et son jeton. */
export type LoginResponseDto = CurrentUserDto & AccessTokenDto;
