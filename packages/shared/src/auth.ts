// POST /api/auth/login
export interface LoginRequestDto {
  username: string;
  password: string;
}

export interface LoginResponseDto {
  // JWT à renvoyer dans « Authorization: Bearer … » sur toutes les autres routes
  accessToken: string;
  // Secondes avant expiration du jeton
  expiresIn: number;
  username: string;
}

// GET /api/auth/me
export interface CurrentUserDto {
  username: string;
}
